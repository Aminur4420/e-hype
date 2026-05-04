import React, { createContext, useContext, useEffect, useState } from 'react';
import { CartItem, Product, Discount, CartTotals, Category } from '../types';
import { useAuth } from './AuthContext';
import { fetchCategories } from '../services/storefrontApi';
import { addCartItem, deleteCartItem, getCart, updateCartItem } from '../services/cartWishlistApi';
import { applyDiscounts, fetchActiveDiscounts } from '../services/discountsApi';
import { toast } from 'sonner';

interface CartContextType {
  cart: CartItem[];
  loading: boolean;
  addToCart: (product: Product, quantity?: number, selectedSize?: string) => Promise<boolean>;
  removeFromCart: (productId: string, selectedSize?: string) => Promise<void>;
  updateQuantity: (productId: string, quantity: number, selectedSize?: string) => Promise<void>;
  updateSize: (productId: string, oldSize: string | undefined, newSize: string) => Promise<void>;
  clearCart: (skipServerSync?: boolean) => Promise<void>;
  totalItems: number;
  totalPrice: number;
  totals: CartTotals;
  couponCode: string;
  setCouponCode: (code: string) => Promise<void>;
  availableDiscounts: Discount[];
  categories: Category[];
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const EMPTY_TOTALS: CartTotals = {
  subtotal: 0,
  discounts: [],
  totalDiscount: 0,
  shipping: 0,
  total: 0,
};

const readGuestCart = (): CartItem[] => {
  try {
    const savedCart = localStorage.getItem('cart');
    return savedCart ? JSON.parse(savedCart) : [];
  } catch {
    return [];
  }
};

const readGuestCouponCode = () => {
  try {
    return localStorage.getItem('cart_coupon_code') || '';
  } catch {
    return '';
  }
};

const mapCartItemsForPricing = (items: CartItem[]) =>
  items.map((item) => ({
    productId: item.id,
    quantity: item.quantity,
    selectedSize: item.selectedSize || '',
  }));

const getAvailableStock = (product: Product, selectedSize?: string) => {
  const normalizedSize = selectedSize || '';

  if (normalizedSize && product.sizes && product.sizes.length > 0) {
    return product.sizes.find((size) => size.size === normalizedSize)?.stock || 0;
  }

  return product.stock || 0;
};

const getStockErrorMessage = (availableStock: number, selectedSize?: string) => {
  if (selectedSize) {
    return availableStock > 0
      ? `Only ${availableStock} items are available for size ${selectedSize}.`
      : `Size ${selectedSize} is out of stock.`;
  }

  return availableStock > 0
    ? `Only ${availableStock} items are currently in stock.`
    : 'This product is out of stock.';
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading: authLoading } = useAuth();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totals, setTotals] = useState<CartTotals>(EMPTY_TOTALS);
  const [availableDiscounts, setAvailableDiscounts] = useState<Discount[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [couponCode, setCouponCodeState] = useState('');

  const applyServerCart = (payload: { cart: CartItem[]; couponCode: string }) => {
    setCart(payload.cart || []);
    setCouponCodeState(payload.couponCode || '');
  };

  const syncGuestCartToServer = async () => {
    const guestCart = readGuestCart();
    if (guestCart.length === 0) {
      return;
    }

    for (const item of guestCart) {
      try {
        await addCartItem(item.id, item.quantity, item.selectedSize);
      } catch (error) {
        console.error(`Failed to sync guest cart item ${item.id}:`, error);
      }
    }

    localStorage.removeItem('cart');
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [discountList, categoryList] = await Promise.all([
          fetchActiveDiscounts(),
          fetchCategories(),
        ]);

        setAvailableDiscounts(discountList);
        setCategories(categoryList);
      } catch (error) {
        console.error('Error loading discount dependencies:', error);
      }
    };

    void fetchData();
  }, []);

  useEffect(() => {
    const loadCart = async () => {
      if (authLoading) {
        return;
      }

      setLoading(true);

      if (user) {
        const guestCouponCode = readGuestCouponCode().trim().toUpperCase();

        try {
          await syncGuestCartToServer();
          localStorage.removeItem('cart_coupon_code');

          const response = await getCart();
          applyServerCart(response);

          if (guestCouponCode !== '' && response.cart.length > 0 && guestCouponCode !== response.couponCode) {
            const pricing = await applyDiscounts({
              items: mapCartItemsForPricing(response.cart),
              couponCode: guestCouponCode,
              persistCart: true,
            });

            setTotals(pricing.totals);
            setCouponCodeState(pricing.couponCode);

            if (pricing.couponCode === '') {
              toast.error(pricing.couponMessage || 'Promo code is not applicable to your cart');
            }
          }
        } catch (error) {
          console.error('Error loading cart from API:', error);
          setCart([]);
          setCouponCodeState('');
          setTotals(EMPTY_TOTALS);
        } finally {
          setLoading(false);
        }

        return;
      }

      setCart(readGuestCart());
      setCouponCodeState(readGuestCouponCode().trim().toUpperCase());
      setLoading(false);
    };

    void loadCart();
  }, [user?.uid, authLoading]);

  useEffect(() => {
    if (!authLoading && !user) {
      localStorage.setItem('cart', JSON.stringify(cart));

      if (couponCode) {
        localStorage.setItem('cart_coupon_code', couponCode);
      } else {
        localStorage.removeItem('cart_coupon_code');
      }
    }
  }, [cart, couponCode, user, authLoading]);

  useEffect(() => {
    let active = true;

    const syncPricing = async () => {
      if (authLoading) {
        return;
      }

      if (cart.length === 0) {
        if (active) {
          setTotals(EMPTY_TOTALS);
        }

        if (couponCode !== '' && active) {
          setCouponCodeState('');
        }

        if (user) {
          try {
            await applyDiscounts({
              items: [],
              couponCode: '',
              persistCart: true,
            });
          } catch (error) {
            console.error('Error clearing persisted cart coupon:', error);
          }
        }

        return;
      }

      try {
        const pricing = await applyDiscounts({
          items: mapCartItemsForPricing(cart),
          couponCode,
          persistCart: Boolean(user),
        });

        if (!active) {
          return;
        }

        setTotals(pricing.totals);

        if (pricing.couponCode !== couponCode) {
          setCouponCodeState(pricing.couponCode);
        }
      } catch (error) {
        console.error('Error refreshing cart pricing:', error);
        if (!active) {
          return;
        }

        const fallbackSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
        setTotals({
          subtotal: fallbackSubtotal,
          discounts: [],
          totalDiscount: 0,
          shipping: 0,
          total: fallbackSubtotal,
        });
      }
    };

    void syncPricing();

    return () => {
      active = false;
    };
  }, [cart, couponCode, user?.uid, authLoading]);

  const addToCart = async (product: Product, quantity: number = 1, selectedSize?: string) => {
    const nextQuantity = Math.max(1, quantity);

    if (user) {
      try {
        const response = await addCartItem(product.id, nextQuantity, selectedSize);
        applyServerCart(response);
        return true;
      } catch (error) {
        console.error('Error adding item to cart:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to add item to cart');
        return false;
      }
    }

    const existingItem = cart.find((item) => item.id === product.id && item.selectedSize === selectedSize);
    const targetQuantity = nextQuantity + (existingItem?.quantity || 0);
    const availableStock = getAvailableStock(product, selectedSize);

    if (targetQuantity > availableStock) {
      toast.error(getStockErrorMessage(availableStock, selectedSize));
      return false;
    }

    setCart((prevCart) => {
      const localItem = prevCart.find((item) => item.id === product.id && item.selectedSize === selectedSize);
      if (localItem) {
        return prevCart.map((item) =>
          (item.id === product.id && item.selectedSize === selectedSize)
            ? { ...item, quantity: item.quantity + nextQuantity }
            : item
        );
      }

      return [...prevCart, { ...product, quantity: nextQuantity, selectedSize }];
    });

    return true;
  };

  const removeFromCart = async (productId: string, selectedSize?: string) => {
    if (user) {
      const item = cart.find((cartItem) => cartItem.id === productId && cartItem.selectedSize === selectedSize);
      if (!item?.cartItemId) {
        return;
      }

      try {
        const response = await deleteCartItem(item.cartItemId);
        applyServerCart(response);
      } catch (error) {
        console.error('Error removing item from cart:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to remove item from cart');
      }

      return;
    }

    setCart((prevCart) => prevCart.filter((item) => !(item.id === productId && item.selectedSize === selectedSize)));
  };

  const updateQuantity = async (productId: string, quantity: number, selectedSize?: string) => {
    if (quantity < 1) {
      return;
    }

    if (user) {
      const item = cart.find((cartItem) => cartItem.id === productId && cartItem.selectedSize === selectedSize);
      if (!item?.cartItemId) {
        return;
      }

      try {
        const response = await updateCartItem(item.cartItemId, { quantity });
        applyServerCart(response);
      } catch (error) {
        console.error('Error updating cart quantity:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to update cart quantity');
      }

      return;
    }

    const item = cart.find((cartItem) => cartItem.id === productId && cartItem.selectedSize === selectedSize);
    if (!item) {
      return;
    }

    const availableStock = getAvailableStock(item, selectedSize);
    if (quantity > availableStock) {
      toast.error(getStockErrorMessage(availableStock, selectedSize));
      return;
    }

    setCart((prevCart) =>
      prevCart.map((cartItem) =>
        (cartItem.id === productId && cartItem.selectedSize === selectedSize)
          ? { ...cartItem, quantity }
          : cartItem
      )
    );
  };

  const updateSize = async (productId: string, oldSize: string | undefined, newSize: string) => {
    if (user) {
      const item = cart.find((cartItem) => cartItem.id === productId && cartItem.selectedSize === oldSize);
      if (!item?.cartItemId) {
        return;
      }

      try {
        const response = await updateCartItem(item.cartItemId, { sizeLabel: newSize });
        applyServerCart(response);
      } catch (error) {
        console.error('Error updating cart size:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to update cart size');
      }

      return;
    }

    setCart((prevCart) => {
      const itemToUpdate = prevCart.find(item => item.id === productId && item.selectedSize === oldSize);
      if (!itemToUpdate) return prevCart;

      const availableStock = getAvailableStock(itemToUpdate, newSize);
      const existingItemWithNewSize = prevCart.find(item => item.id === productId && item.selectedSize === newSize);
      const targetQuantity = itemToUpdate.quantity + (existingItemWithNewSize?.quantity || 0);

      if (targetQuantity > availableStock) {
        toast.error(getStockErrorMessage(availableStock, newSize));
        return prevCart;
      }

      if (existingItemWithNewSize) {
        return prevCart
          .filter(item => !(item.id === productId && item.selectedSize === oldSize))
          .map(item =>
            (item.id === productId && item.selectedSize === newSize)
              ? { ...item, quantity: item.quantity + itemToUpdate.quantity }
              : item
          );
      }

      return prevCart.map(item =>
        (item.id === productId && item.selectedSize === oldSize)
          ? { ...item, selectedSize: newSize }
          : item
      );
    });
  };

  const clearCart = async (skipServerSync: boolean = false) => {
    if (user && !skipServerSync) {
      const cartItems = [...cart];

      try {
        for (const item of cartItems) {
          if (item.cartItemId) {
            await deleteCartItem(item.cartItemId);
          }
        }
      } catch (error) {
        console.error('Error clearing cart:', error);
      }
    }

    setCart([]);
    setCouponCodeState('');
    setTotals(EMPTY_TOTALS);

    if (!user) {
      localStorage.removeItem('cart');
      localStorage.removeItem('cart_coupon_code');
    }
  };

  const setCouponCode = async (code: string) => {
    const normalizedCode = code.trim().toUpperCase();

    if (cart.length === 0) {
      setCouponCodeState('');
      setTotals(EMPTY_TOTALS);
      return;
    }

    try {
      const pricing = await applyDiscounts({
        items: mapCartItemsForPricing(cart),
        couponCode: normalizedCode,
        persistCart: Boolean(user),
      });

      setTotals(pricing.totals);
      setCouponCodeState(pricing.couponCode);

      if (normalizedCode === '') {
        return;
      }

      if (pricing.couponCode === '') {
        toast.error(pricing.couponMessage || 'Promo code is not applicable to your cart');
        return;
      }

      toast.success('Promo code applied successfully');
    } catch (error) {
      console.error('Error applying promo code:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to apply promo code');
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        addToCart,
        removeFromCart,
        updateQuantity,
        updateSize,
        clearCart,
        totalItems,
        totalPrice,
        totals,
        couponCode,
        setCouponCode,
        availableDiscounts,
        categories
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
