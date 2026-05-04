import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, User, Search, Menu, X, Heart, LogOut, Home, ShoppingBag, Info, LayoutDashboard, Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { motion, AnimatePresence } from 'motion/react';

const Navbar: React.FC = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const { user, profile, isAdmin, logout } = useAuth();
  const { totalItems } = useCart();
  const { wishlist } = useWishlist();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      navigate(`/shop?search=${encodeURIComponent(searchTerm.trim())}`);
      setIsSearchOpen(false);
      setSearchTerm('');
    }
  };

  const userDisplayName = profile?.displayName || user?.displayName || 'User';
  const userPhoto = user?.photoURL;

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-zinc-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <Zap size={24} className="text-black fill-current" />
            <span className="text-2xl font-sans font-black tracking-tighter text-black uppercase">E-HYPE</span>
          </Link>

          {/* Desktop Menu */}
          <div className="hidden md:flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2 text-sm uppercase tracking-widest hover:text-zinc-500 transition-colors group">
              <Home size={16} className="text-zinc-400 group-hover:text-black transition-colors" />
              <span>Home</span>
            </Link>
            <Link to="/shop" className="flex items-center space-x-2 text-sm uppercase tracking-widest hover:text-zinc-500 transition-colors group">
              <ShoppingBag size={16} className="text-zinc-400 group-hover:text-black transition-colors" />
              <span>Shop</span>
            </Link>
            <Link to="/about" className="flex items-center space-x-2 text-sm uppercase tracking-widest hover:text-zinc-500 transition-colors group">
              <Info size={16} className="text-zinc-400 group-hover:text-black transition-colors" />
              <span>About Us</span>
            </Link>
            {isAdmin && (
              <Link to="/admin" className="flex items-center space-x-2 text-sm uppercase tracking-widest text-black font-bold hover:text-zinc-500 transition-colors group">
                <LayoutDashboard size={16} className="text-black group-hover:text-zinc-500 transition-colors" />
                <span>Admin</span>
              </Link>
            )}
          </div>

          {/* Icons */}
          <div className="hidden md:flex items-center space-x-6">
            <div className="relative flex items-center">
              <AnimatePresence>
                {isSearchOpen && (
                  <motion.form
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 240, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    onSubmit={handleSearch}
                    className="overflow-hidden mr-2"
                  >
                    <input
                      autoFocus
                      type="text"
                      placeholder="Search products..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="w-full bg-zinc-50 border-none rounded-full py-2 px-4 text-sm focus:ring-1 focus:ring-black outline-none"
                    />
                  </motion.form>
                )}
              </AnimatePresence>
              <button 
                onClick={() => setIsSearchOpen(!isSearchOpen)}
                className="hover:text-zinc-500 transition-colors"
              >
                {isSearchOpen ? <X size={20} /> : <Search size={20} />}
              </button>
            </div>
            
            <Link to="/wishlist" className="relative group p-2 hover:bg-zinc-50 rounded-full transition-all">
              <Heart size={20} className="group-hover:scale-110 transition-transform" />
              {wishlist.length > 0 && (
                <span className="absolute top-0 right-0 bg-black text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center border-2 border-white shadow-sm">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link to="/cart" className="relative group p-2 hover:bg-zinc-50 rounded-full transition-all">
              <ShoppingCart size={20} className="group-hover:scale-110 transition-transform" />
              {totalItems > 0 && (
                <span className="absolute top-0 right-0 bg-black text-white text-[10px] font-bold rounded-full h-5 w-5 flex items-center justify-center border-2 border-white shadow-sm">
                  {totalItems}
                </span>
              )}
            </Link>

            {user ? (
              <div className="flex items-center space-x-4 pl-4 border-l border-zinc-100">
                <Link to="/profile" className="flex items-center space-x-3 group">
                  <div className="relative">
                    {userPhoto ? (
                      <img 
                        src={userPhoto} 
                        alt={userDisplayName} 
                        className="w-8 h-8 rounded-full object-cover border border-zinc-200 group-hover:border-black transition-colors"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-full bg-zinc-100 flex items-center justify-center group-hover:bg-zinc-200 transition-colors">
                        <User size={16} />
                      </div>
                    )}
                  </div>
                  <span className="text-xs font-bold uppercase tracking-widest hidden lg:block group-hover:text-zinc-500 transition-colors">
                    {userDisplayName.split(' ')[0]}
                  </span>
                </Link>
                <button 
                  onClick={handleLogout} 
                  className="p-2 hover:bg-red-50 text-zinc-400 hover:text-red-500 rounded-full transition-all"
                  title="Logout"
                >
                  <LogOut size={18} />
                </button>
              </div>
            ) : (
              <Link to="/login" className="text-xs font-bold uppercase tracking-widest border border-black px-6 py-2.5 hover:bg-black hover:text-white transition-all">
                Login
              </Link>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center space-x-2">
            <button 
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className="p-2 hover:bg-zinc-50 rounded-full transition-all"
            >
              <Search size={20} />
            </button>
            <Link to="/wishlist" className="relative p-2 hover:bg-zinc-50 rounded-full transition-all">
              <Heart size={20} />
              {wishlist.length > 0 && (
                <span className="absolute top-0 right-0 bg-black text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center border border-white">
                  {wishlist.length}
                </span>
              )}
            </Link>
            <Link to="/cart" className="relative p-2 hover:bg-zinc-50 rounded-full transition-all">
              <ShoppingCart size={20} />
              {totalItems > 0 && (
                <span className="absolute top-0 right-0 bg-black text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center border border-white">
                  {totalItems}
                </span>
              )}
            </Link>
            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)} 
              className="p-2 hover:bg-zinc-50 rounded-full transition-all"
            >
              {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-white border-b border-zinc-100 px-4 py-4"
          >
            <form onSubmit={handleSearch} className="relative">
              <input
                autoFocus
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-zinc-50 border-none rounded-xl py-3 !pl-16 pr-4 text-sm focus:ring-1 focus:ring-black outline-none"
              />
              <Search size={18} className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
              <button 
                type="button"
                onClick={() => setIsSearchOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400"
              >
                <X size={18} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile Menu */}
      <AnimatePresence>
        {isMenuOpen && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-white border-b border-zinc-100 py-6 px-6 space-y-6 overflow-hidden"
          >
            <div className="space-y-4">
              <Link to="/" className="flex items-center space-x-4 text-sm font-bold uppercase tracking-widest py-3 border-b border-zinc-50" onClick={() => setIsMenuOpen(false)}>
                <Home size={20} className="text-zinc-400" />
                <span>Home</span>
              </Link>
              <Link to="/shop" className="flex items-center space-x-4 text-sm font-bold uppercase tracking-widest py-3 border-b border-zinc-50" onClick={() => setIsMenuOpen(false)}>
                <ShoppingBag size={20} className="text-zinc-400" />
                <span>Shop</span>
              </Link>
              <Link to="/about" className="flex items-center space-x-4 text-sm font-bold uppercase tracking-widest py-3 border-b border-zinc-50" onClick={() => setIsMenuOpen(false)}>
                <Info size={20} className="text-zinc-400" />
                <span>About Us</span>
              </Link>
              {isAdmin && (
                <Link to="/admin" className="flex items-center space-x-4 text-sm font-bold uppercase tracking-widest py-3 border-b border-zinc-50 text-black" onClick={() => setIsMenuOpen(false)}>
                  <LayoutDashboard size={20} className="text-black" />
                  <span>Admin Panel</span>
                </Link>
              )}
            </div>

            <div className="pt-6 border-t border-zinc-100">
              {user ? (
                <div className="space-y-4">
                  <Link to="/profile" className="flex items-center space-x-3" onClick={() => setIsMenuOpen(false)}>
                    {userPhoto ? (
                      <img src={userPhoto} alt={userDisplayName} className="w-10 h-10 rounded-full object-cover border border-zinc-200" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-zinc-100 flex items-center justify-center">
                        <User size={20} />
                      </div>
                    )}
                    <div className="flex flex-col">
                      <span className="text-sm font-bold">{userDisplayName}</span>
                      <span className="text-[10px] text-zinc-400 uppercase tracking-widest">View Profile</span>
                    </div>
                  </Link>
                  <button 
                    onClick={() => { handleLogout(); setIsMenuOpen(false); }} 
                    className="w-full py-4 bg-zinc-50 text-red-500 rounded-2xl text-sm font-bold uppercase tracking-widest hover:bg-red-50 transition-colors"
                  >
                    Logout
                  </button>
                </div>
              ) : (
                <Link 
                  to="/login" 
                  className="block w-full py-4 bg-black text-white text-center rounded-2xl text-sm font-bold uppercase tracking-widest shadow-lg shadow-zinc-200" 
                  onClick={() => setIsMenuOpen(false)}
                >
                  Login / Sign Up
                </Link>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
};

export default Navbar;

