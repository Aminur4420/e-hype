import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import {
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ShoppingBag,
  Tag,
  Percent,
  Truck,
  Zap,
  Gift,
  Users,
  Package,
  Layers,
} from 'lucide-react';
import { motion } from 'motion/react';
import { DiscountType } from '../types';
import { getProductDiscount, getDiscountedPrice } from '../utils/discountUtils';

const Cart: React.FC = () => {
  const {
    cart,
    loading,
    removeFromCart,
    updateQuantity,
    totals,
    couponCode,
    setCouponCode,
    availableDiscounts,
    categories,
  } = useCart();

  const [couponInput, setCouponInput] = useState(couponCode);
  const navigate = useNavigate();

  const handleApplyCoupon = () => {
    void setCouponCode(couponInput);
  };

  useEffect(() => {
    setCouponInput(couponCode);
  }, [couponCode]);

  const getDiscountIcon = (type: DiscountType) => {
    switch (type) {
      case DiscountType.PRODUCT_SPECIFIC:
        return <Tag size={14} />;
      case DiscountType.CATEGORY:
        return <Layers size={14} />;
      case DiscountType.PERCENTAGE:
        return <Percent size={14} />;
      case DiscountType.FIXED_AMOUNT:
        return <Gift size={14} />;
      case DiscountType.COUPON:
        return <Tag size={14} />;
      case DiscountType.CART_BASED:
        return <ShoppingBag size={14} />;
      case DiscountType.BUNDLE:
        return <Package size={14} />;
      case DiscountType.BOGO:
        return <Layers size={14} />;
      case DiscountType.FREE_SHIPPING:
        return <Truck size={14} />;
      case DiscountType.FLASH_SALE:
        return <Zap size={14} />;
      case DiscountType.USER_BASED:
        return <Users size={14} />;
      default:
        return <Tag size={14} />;
    }
  };

  const discountOrder = [
    DiscountType.PRODUCT_SPECIFIC,
    DiscountType.CATEGORY,
    DiscountType.PERCENTAGE,
    DiscountType.FIXED_AMOUNT,
    DiscountType.COUPON,
    DiscountType.CART_BASED,
    DiscountType.BUNDLE,
    DiscountType.BOGO,
    DiscountType.FREE_SHIPPING,
    DiscountType.FLASH_SALE,
    DiscountType.USER_BASED,
  ];

  const sortedDiscounts = [...availableDiscounts].sort((a, b) => {
    return discountOrder.indexOf(a.type) - discountOrder.indexOf(b.type);
  });

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-50">
        <div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (cart.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-8"
        >
          <div className="w-32 h-32 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
            <ShoppingBag size={48} className="text-zinc-400" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Your Cart is Empty</h1>
          <p className="text-zinc-500 max-w-md mx-auto">
            Discover our curated selection of minimalist pieces and start building your
            personal collection today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/shop" className="minimal-button inline-block px-12">
              Start Shopping
            </Link>
            <Link
              to="/shop"
              className="px-12 py-4 border border-zinc-200 rounded-2xl font-bold uppercase tracking-widest text-xs hover:bg-zinc-50 transition-all"
            >
              Continue Shopping
            </Link>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
      <h1 className="text-4xl font-bold tracking-tight mb-12">Your Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-16">
        <div className="lg:col-span-2 space-y-8">
          {cart.map((item) => {
            const itemDiscount = getProductDiscount(item, availableDiscounts, categories);
            const discountedUnitPrice = getDiscountedPrice(item, itemDiscount);

            return (
              <motion.div
                key={item.cartItemId || `${item.id}-${item.selectedSize || 'default'}`}
                layout
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="minimal-card flex flex-col sm:flex-row gap-8 p-8 bg-white"
              >
                <div className="w-full sm:w-40 aspect-square overflow-hidden bg-zinc-50 rounded-2xl flex items-center justify-center">
                  <img
                    src={item.images[0]}
                    alt={item.name}
                    className="w-full h-full object-contain p-4"
                    referrerPolicy="no-referrer"
                  />
                </div>

                <div className="flex-grow flex flex-col justify-between py-2">
                  <div className="flex justify-between items-start gap-4">
                    <div className="min-w-0">
                      <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest mb-2">
                        {item.category}
                      </p>
                      <Link
                        to={`/product/${item.id}`}
                        className="text-xl font-bold hover:text-zinc-600 transition-colors truncate block"
                      >
                        {item.name}
                      </Link>
                      {item.selectedSize && (
                        <p className="text-xs font-bold text-zinc-500 mt-2 uppercase tracking-widest">
                          Size: {item.selectedSize}
                        </p>
                      )}
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id, item.selectedSize)}
                      className="p-2 text-zinc-300 hover:text-red-500 transition-colors bg-zinc-50 rounded-full shrink-0"
                      aria-label="Remove item"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="flex justify-between items-end mt-8 gap-4">
                    <div className="flex items-center bg-zinc-50 rounded-2xl p-1 shrink-0">
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1, item.selectedSize)
                        }
                        className="p-2 hover:bg-white rounded-xl transition-all"
                        aria-label="Decrease quantity"
                      >
                        <Minus size={16} />
                      </button>

                      <span className="px-6 font-bold">{item.quantity}</span>

                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1, item.selectedSize)
                        }
                        className="p-2 hover:bg-white rounded-xl transition-all"
                        aria-label="Increase quantity"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    <div className="text-right min-w-0">
                      <p className="text-2xl font-bold text-black">
                        TK {(discountedUnitPrice * item.quantity).toLocaleString()}
                      </p>
                      {itemDiscount && (
                        <p className="text-xs text-zinc-400 line-through">
                          TK {(item.price * item.quantity).toLocaleString()}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="lg:col-span-1">
          <div className="sticky top-32 space-y-8">
            {sortedDiscounts.length > 0 && (
              <div className="minimal-card p-8 bg-zinc-50 border-dashed border-2 border-zinc-200">
                <h3 className="text-sm font-bold uppercase tracking-widest mb-6 flex items-center gap-2">
                  <Tag size={16} />
                  Available Offers
                </h3>

                <div className="space-y-4">
                  {sortedDiscounts.map((discount) => (
                    <div
                      key={discount.id}
                      className="flex gap-4 items-start p-4 bg-white rounded-2xl border border-zinc-100 shadow-sm"
                    >
                      <div className="p-2 bg-zinc-50 rounded-xl text-zinc-600">
                        {getDiscountIcon(discount.type)}
                      </div>

                      <div>
                        <p className="text-xs font-bold text-black mb-1">{discount.type}</p>
                        <p className="text-xs text-zinc-500 leading-relaxed">
                          {discount.description}
                        </p>

                        {discount.code && (
                          <div className="mt-2 inline-block px-2 py-1 bg-zinc-100 rounded-md text-[10px] font-mono font-bold text-zinc-600 uppercase">
                            Code: {discount.code}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="minimal-card p-10 bg-white">
              <h2 className="text-2xl font-bold mb-8 tracking-tight">Summary</h2>

              <div className="space-y-6 mb-10">
                <div className="flex justify-between text-zinc-500 font-medium">
                  <span>Subtotal</span>
                  <span className="text-black">TK {totals.subtotal.toLocaleString()}</span>
                </div>

                {totals.discounts.length > 0 && (
                  <div className="space-y-4 pt-4 border-t border-zinc-50">
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">
                      Applied Discounts
                    </p>

                    {totals.discounts.map((discount, idx) => (
                      <div
                        key={idx}
                        className="flex justify-between items-center gap-3 text-sm"
                      >
                        <div className="flex items-center gap-2 text-emerald-600 font-medium min-w-0">
                          {getDiscountIcon(discount.type)}
                          <span>{discount.description}</span>
                        </div>
                        <span className="text-emerald-600 font-bold shrink-0">
                          -TK {discount.amount.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex justify-between text-zinc-500 font-medium">
                  <span>Shipping</span>
                  <span
                    className={
                      totals.shipping === 0
                        ? 'text-emerald-600 font-bold uppercase text-xs tracking-widest'
                        : 'text-black'
                    }
                  >
                    {totals.shipping === 0 ? 'Free' : `TK ${totals.shipping.toLocaleString()}`}
                  </span>
                </div>

                <div className="pt-6 border-t border-zinc-100">
                  <div className="mb-6">
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest mb-3">
                      Promo Code
                    </p>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter code"
                        className="flex-grow bg-zinc-50 border-none rounded-xl px-4 py-3 text-sm focus:ring-1 focus:ring-black transition-all"
                      />
                      <button
                        onClick={handleApplyCoupon}
                        className="bg-black text-white px-6 py-3 rounded-xl text-xs font-bold uppercase tracking-widest hover:bg-zinc-800 transition-all"
                      >
                        Apply
                      </button>
                    </div>
                  </div>

                  <div className="flex justify-between text-2xl font-bold">
                    <span>Total</span>
                    <span>TK {totals.total.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <button
                onClick={() => navigate('/checkout')}
                className="minimal-button w-full flex items-center justify-center space-x-3 py-6"
              >
                <span className="text-lg">Checkout</span>
                <ArrowRight size={20} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;