import React, { createContext, useContext, useState, useEffect } from 'react';
import { Product } from '../types';
import { useAuth } from './AuthContext';
import { toast } from 'sonner';
import { addWishlistItem, deleteWishlistItem, getWishlist } from '../services/cartWishlistApi';
import { fetchProductById } from '../services/storefrontApi';

interface WishlistContextType {
  wishlist: string[];
  wishlistProducts: Product[];
  loading: boolean;
  toggleWishlist: (productId: string) => Promise<void>;
  isInWishlist: (productId: string) => boolean;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

const readGuestWishlist = (): string[] => {
  try {
    const savedWishlist = localStorage.getItem('wishlist');
    return savedWishlist ? JSON.parse(savedWishlist) : [];
  } catch {
    return [];
  }
};

export const WishlistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchGuestWishlistProducts = async (productIds: string[]) => {
    if (productIds.length === 0) {
      return [] as Product[];
    }

    const products = await Promise.all(
      productIds.map(async (productId) => {
        try {
          return await fetchProductById(productId);
        } catch (error) {
          console.error(`Error fetching guest wishlist product ${productId}:`, error);
          return null;
        }
      })
    );

    return products.filter((product): product is Product => product !== null);
  };

  const syncGuestWishlistToServer = async () => {
    const guestWishlist = readGuestWishlist();
    if (guestWishlist.length === 0) {
      return;
    }

    for (const productId of guestWishlist) {
      try {
        await addWishlistItem(productId);
      } catch (error) {
        console.error(`Failed to sync guest wishlist item ${productId}:`, error);
      }
    }

    localStorage.removeItem('wishlist');
  };

  const refreshWishlist = async () => {
    if (authLoading) {
      return;
    }

    setLoading(true);

    if (user) {
      try {
        await syncGuestWishlistToServer();
        const response = await getWishlist();
        setWishlist(response.wishlist || []);
        setWishlistProducts(response.products || []);
      } catch (error) {
        console.error('Error loading wishlist from API:', error);
        setWishlist([]);
        setWishlistProducts([]);
      } finally {
        setLoading(false);
      }

      return;
    }

    const guestWishlist = readGuestWishlist();
    setWishlist(guestWishlist);

    try {
      const products = await fetchGuestWishlistProducts(guestWishlist);
      setWishlistProducts(products);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refreshWishlist();
  }, [user?.uid, authLoading]);

  useEffect(() => {
    if (!authLoading && !user) {
      localStorage.setItem('wishlist', JSON.stringify(wishlist));
    }
  }, [wishlist, user, authLoading]);

  const toggleWishlist = async (productId: string) => {
    const isCurrentlyIn = wishlist.includes(productId);
    
    if (user) {
      try {
        const response = isCurrentlyIn
          ? await deleteWishlistItem(productId)
          : await addWishlistItem(productId);

        setWishlist(response.wishlist || []);
        setWishlistProducts(response.products || []);
        toast.success(isCurrentlyIn ? 'Removed from wishlist' : 'Added to wishlist');
      } catch (error) {
        console.error('Error updating wishlist:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to update wishlist');
      }

      return;
    }

    const nextWishlist = isCurrentlyIn
      ? wishlist.filter((id) => id !== productId)
      : [...wishlist, productId];

    setLoading(true);
    setWishlist(nextWishlist);

    try {
      const products = await fetchGuestWishlistProducts(nextWishlist);
      setWishlistProducts(products);
      toast.success(isCurrentlyIn ? 'Removed from wishlist' : 'Added to wishlist');
    } catch (error) {
      console.error('Error updating guest wishlist:', error);
      toast.error('Failed to update wishlist');
    } finally {
      setLoading(false);
    }
  };

  const isInWishlist = (productId: string) => wishlist.includes(productId);

  return (
    <WishlistContext.Provider value={{ wishlist, wishlistProducts, loading, toggleWishlist, isInWishlist, refreshWishlist }}>
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (context === undefined) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};