import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingCart, Heart } from 'lucide-react';
import { Product, DiscountType } from '../types';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import QuickBuyModal from './QuickBuyModal';
import {
  getProductDiscount,
  getDiscountedPrice,
  formatDiscountLabel,
} from '../utils/discountUtils';

interface ProductCardProps {
  product: Product;
  hideDescription?: boolean;
}

const ProductCard: React.FC<ProductCardProps> = ({
  product,
  hideDescription = false,
}) => {
  const { addToCart, availableDiscounts, categories } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [isQuickBuyOpen, setIsQuickBuyOpen] = useState(false);

  const isWishlisted = isInWishlist(product.id);

  const productDiscount = getProductDiscount(product, availableDiscounts, categories);
  const discountedPrice = getDiscountedPrice(product, productDiscount);

  const hasManualDiscount =
    !!product.originalPrice && product.originalPrice > product.price;

  const displayOriginalPrice = hasManualDiscount
    ? product.originalPrice
    : productDiscount
      ? product.price
      : null;

  const displayCurrentPrice = hasManualDiscount
    ? product.price
    : discountedPrice;

  const discountPercentage = hasManualDiscount
    ? Math.round(
        ((product.originalPrice! - product.price) / product.originalPrice!) * 100
      )
    : productDiscount
      ? productDiscount.value
      : null;

  const handleAddToCart = async () => {
    try {
      const added = await addToCart(product);
      if (added) {
        toast.success(`${product.name} added to cart`);
      }
    } catch (error) {
      console.error('Add to cart failed:', error);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        whileHover={{ y: -10, scale: 1.01 }}
        viewport={{ once: true }}
        transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
        className="minimal-card group relative flex h-full flex-col rounded-[1rem] bg-white transition-all duration-500 hover:shadow-[0_30px_60px_-15px_rgba(0,0,0,0.1)] md:rounded-[2rem]"
      >
        {/* Image */}
        <div className="relative aspect-square overflow-hidden rounded-t-[1rem] bg-zinc-50 md:rounded-t-[2rem]">
          {(productDiscount || hasManualDiscount) && (
            <div
              className={`absolute top-2 left-2 z-10 flex items-center gap-1 rounded-full px-2 py-1 text-[8px] font-bold uppercase tracking-widest text-white shadow-lg backdrop-blur-md md:top-5 md:left-5 md:gap-2 md:px-3 md:py-1.5 md:text-[10px] ${
                productDiscount?.type === DiscountType.FLASH_SALE
                  ? 'bg-red-500'
                  : productDiscount?.type === DiscountType.BOGO
                    ? 'bg-indigo-500'
                    : 'bg-emerald-500'
              }`}
            >
              <span className="h-1 w-1 animate-pulse rounded-full bg-white md:h-1.5 md:w-1.5" />
              {hasManualDiscount
                ? `${discountPercentage}% OFF`
                : formatDiscountLabel(productDiscount)}
            </div>
          )}

          <Link to={`/product/${product.id}`} className="block h-full w-full">
            <img
              src={product.images[0] || 'https://picsum.photos/seed/minimal/600/600'}
              alt={product.name}
              className="h-full w-full object-cover object-center transition-transform duration-1000 ease-out group-hover:scale-110"
              referrerPolicy="no-referrer"
            />
          </Link>

          <button
            onClick={() => toggleWishlist(product.id)}
            className={`absolute top-2 right-2 rounded-full bg-white p-1.5 shadow-sm transition-all duration-300 hover:scale-110 active:scale-95 md:top-5 md:right-5 md:p-3 ${
              isWishlisted ? 'text-red-500' : 'text-zinc-300 hover:text-black'
            }`}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          >
            <Heart
              size={14}
              className="md:h-[18px] md:w-[18px]"
              fill={isWishlisted ? 'currentColor' : 'none'}
            />
          </button>
        </div>

        {/* Content */}
        <div className="flex flex-grow flex-col p-3 md:p-8">
          <div className="mb-2 md:mb-4">
            {displayOriginalPrice && (
              <p className="mb-1 whitespace-nowrap text-[10px] font-bold text-red-500 line-through md:text-xs">
                TK {displayOriginalPrice.toLocaleString()}
              </p>
            )}

            <Link
              to={`/product/${product.id}`}
              className="block w-full truncate text-xs font-bold tracking-tight transition-colors hover:text-zinc-600 md:text-lg"
            >
              {product.name}
            </Link>

            {!hideDescription && (
              <p className="mt-1.5 hidden min-h-[2.5rem] text-xs leading-relaxed text-zinc-400 line-clamp-2 md:block">
                {product.description || 'Premium quality product for your daily needs.'}
              </p>
            )}
          </div>

          <div className="mt-auto flex flex-col justify-between gap-2 border-t border-zinc-50 pt-2 md:flex-row md:items-center md:pt-6">
            <div className="space-y-0.5 md:space-y-1.5">
              <div className="flex items-center gap-1 md:gap-2">
                <p className="text-sm font-bold tracking-tighter text-black md:text-xl">
                  TK {displayCurrentPrice.toLocaleString()}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between space-x-2 md:justify-end md:space-x-3">
              <button
                onClick={() => setIsQuickBuyOpen(true)}
                className="py-1 text-[8px] font-bold uppercase tracking-widest text-zinc-400 transition-colors hover:text-black md:py-2 md:text-[10px]"
              >
                Quick View
              </button>

              <button
                onClick={handleAddToCart}
                className="rounded-lg bg-black p-1.5 text-white shadow-lg shadow-zinc-100 transition-all duration-300 hover:bg-zinc-800 active:scale-95 md:rounded-xl md:p-2.5"
                aria-label="Add to cart"
              >
                <ShoppingCart size={12} className="md:h-[16px] md:w-[16px]" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      <QuickBuyModal
        product={product}
        isOpen={isQuickBuyOpen}
        onClose={() => setIsQuickBuyOpen(false)}
        discountedPrice={displayCurrentPrice}
      />
    </>
  );
};

export default ProductCard;
