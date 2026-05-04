import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, Plus, Minus, ShoppingBag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Product, ProductSize } from '../types';
import { toast } from 'sonner';

interface QuickBuyModalProps {
  product: Product;
  isOpen: boolean;
  onClose: () => void;
  discountedPrice: number;
}

const QuickBuyModal: React.FC<QuickBuyModalProps> = ({ product, isOpen, onClose, discountedPrice }) => {
  const navigate = useNavigate();
  const [quantity, setQuantity] = useState(1);
  const [selectedSize, setSelectedSize] = useState<string>(
    product.sizes && product.sizes.length > 0 ? product.sizes.find(s => s.stock > 0)?.size || '' : ''
  );

  const handleProceed = () => {
    if (product.sizes && product.sizes.length > 0 && !selectedSize) {
      toast.error('Please select a size');
      return;
    }
    navigate(`/buy-now/${product.id}?qty=${quantity}${selectedSize ? `&size=${selectedSize}` : ''}`);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-lg bg-white rounded-[2.5rem] shadow-2xl overflow-hidden"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-6 right-6 p-2 hover:bg-zinc-100 rounded-full transition-all z-10"
            >
              <X size={20} />
            </button>

            <div className="p-8 sm:p-10">
              <div className="flex flex-col sm:flex-row gap-8">
                {/* Image Preview */}
                <div className="w-full sm:w-40 aspect-square bg-zinc-50 rounded-3xl overflow-hidden shrink-0">
                  <img
                    src={product.images[0] || 'https://picsum.photos/seed/minimal/400/400'}
                    alt={product.name}
                    className="w-full h-full object-contain p-4"
                    referrerPolicy="no-referrer"
                  />
                </div>

                {/* Info */}
                <div className="flex-1 space-y-4">
                  <div>
                    <h3 className="text-xl font-bold tracking-tight line-clamp-1">{product.name}</h3>
                    <p className="text-2xl font-bold mt-1">TK {discountedPrice.toLocaleString()}</p>
                  </div>

                  {/* Size Selector */}
                  {product.sizes && product.sizes.length > 0 && (
                    <div className="space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Select Size</span>
                        {selectedSize && (
                          <span className="text-[10px] font-bold text-zinc-400">
                            {product.sizes.find(s => s.size === selectedSize)?.stock || 0} in stock
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {product.sizes.map((sizeObj: ProductSize) => (
                          <button
                            key={sizeObj.size}
                            onClick={() => setSelectedSize(sizeObj.size)}
                            disabled={sizeObj.stock === 0}
                            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all border ${
                              selectedSize === sizeObj.size
                                ? 'bg-black text-white border-black shadow-lg shadow-zinc-200'
                                : sizeObj.stock === 0
                                ? 'bg-zinc-50 text-zinc-200 border-zinc-100 cursor-not-allowed'
                                : 'bg-white text-zinc-400 border-zinc-100 hover:border-black hover:text-black'
                            }`}
                          >
                            {sizeObj.size}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Quantity */}
                  <div className="space-y-3">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Quantity</span>
                    <div className="flex items-center space-x-4 bg-zinc-50 rounded-2xl border border-zinc-100 p-1.5 w-fit">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white transition-colors text-zinc-400 hover:text-black"
                      >
                        <Minus size={16} />
                      </button>
                      <span className="w-6 text-center font-bold text-sm">{quantity}</span>
                      <button
                        onClick={() => setQuantity(quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center rounded-xl hover:bg-white transition-colors text-zinc-400 hover:text-black"
                      >
                        <Plus size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Button */}
              <div className="mt-10">
                <button
                  onClick={handleProceed}
                  className="minimal-button w-full py-5 flex items-center justify-center gap-3 group"
                >
                  <ShoppingBag size={20} className="group-hover:scale-110 transition-transform" />
                  <span className="text-lg">Proceed to Checkout</span>
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default QuickBuyModal;
