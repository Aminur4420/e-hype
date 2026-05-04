import React from 'react';
import { Link } from 'react-router-dom';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { Trash2, ShoppingBag, Heart, ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';

const Wishlist: React.FC = () => {
  const { wishlist, wishlistProducts: products, loading, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-zinc-50">
        <div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (wishlist.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-8"
        >
          <div className="w-32 h-32 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
            <Heart size={48} className="text-zinc-400" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Your Wishlist is Empty</h1>
          <p className="text-zinc-500 max-w-md mx-auto">Save your favorite pieces here to keep track of what you love.</p>
          <Link to="/shop" className="minimal-button inline-block px-12">Explore Collection</Link>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
      <h1 className="text-4xl font-bold tracking-tight mb-12">Your Wishlist</h1>
      
      <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-3 gap-2 md:gap-12">
        {products.map((product) => (
          <motion.div
            key={product.id}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="minimal-card group bg-white p-3 md:p-8 rounded-[1rem] md:rounded-[2rem]"
          >
            <div className="relative aspect-square overflow-hidden bg-zinc-50 rounded-xl md:rounded-2xl mb-4 md:mb-8 flex items-center justify-center">
              <img 
                src={product.images[0]} 
                alt={product.name} 
                className="w-full h-full object-contain p-4 md:p-8 group-hover:scale-110 transition-transform duration-700" 
                referrerPolicy="no-referrer" 
              />
              <button
                onClick={() => toggleWishlist(product.id)}
                className="absolute top-2 right-2 md:top-6 md:right-6 p-1.5 md:p-3 bg-white rounded-full shadow-sm hover:text-red-500 transition-colors"
              >
                <Trash2 size={14} className="md:w-[18px] md:h-[18px]" />
              </button>
            </div>
            
            <div className="space-y-2 md:space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start">
                <div className="w-full">
                  <p className="text-zinc-400 text-[8px] md:text-[10px] font-bold uppercase tracking-widest mb-1 md:mb-2">{product.category}</p>
                  <Link to={`/product/${product.id}`} className="text-xs md:text-xl font-bold hover:text-zinc-600 transition-colors line-clamp-1">{product.name}</Link>
                </div>
                <p className="text-sm md:text-xl font-bold mt-1 md:mt-0">TK {product.price.toLocaleString()}</p>
              </div>

              <div className="pt-2 md:pt-6 flex gap-2 md:gap-4">
                <button
                  onClick={async () => {
                    const added = await addToCart(product);
                    if (added) {
                      toast.success(`${product.name} added to cart`);
                    }
                  }}
                  className="minimal-button flex-grow flex items-center justify-center space-x-2 md:space-x-3 py-2 md:py-4 rounded-lg md:rounded-2xl"
                >
                  <ShoppingBag size={14} className="md:w-[18px] md:h-[18px]" />
                  <span className="text-[10px] md:text-base">Add</span>
                </button>
                <Link 
                  to={`/product/${product.id}`}
                  className="p-2 md:p-4 bg-zinc-100 rounded-lg md:rounded-2xl hover:bg-zinc-200 transition-colors flex items-center justify-center"
                >
                  <ArrowRight size={14} className="md:w-[20px] md:h-[20px]" />
                </Link>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
};

export default Wishlist;