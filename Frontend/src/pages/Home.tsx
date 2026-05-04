import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Product, Banner } from '../types';
import ProductCard from '../components/ProductCard';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowRight, Search, SlidersHorizontal, X, ChevronDown, ChevronRight, ChevronLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

import { useCart } from '../context/CartContext';
import { fetchBanners, fetchBestSellerProducts, fetchFeaturedProducts, fetchProducts } from '../services/storefrontApi';

// Swiper imports
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Pagination, Navigation } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/pagination';
import 'swiper/css/navigation';

const Home: React.FC = () => {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [newArrivals, setNewArrivals] = useState<Product[]>([]);
  const [bestSellers, setBestSellers] = useState<Product[]>([]);
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [discountProducts, setDiscountProducts] = useState<Product[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const { user } = useAuth();
  const { categories: fetchedCategories } = useCart();
  const navigate = useNavigate();

  const categories = fetchedCategories;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [products, bannerList, bestSellerList, featuredList] = await Promise.all([
          fetchProducts(),
          fetchBanners(),
          fetchBestSellerProducts(4),
          fetchFeaturedProducts(4),
        ]);

        setAllProducts(products);
        
        // New Arrivals (Top 4 by createdAt)
        const sortedByNewest = [...products].sort((a, b) => {
          const dateA = a.createdAt?.seconds ? a.createdAt.seconds : new Date(a.createdAt).getTime();
          const dateB = b.createdAt?.seconds ? b.createdAt.seconds : new Date(b.createdAt).getTime();
          return dateB - dateA;
        });
        setNewArrivals(sortedByNewest.slice(0, 4));

        setBestSellers(bestSellerList.slice(0, 4));
        setFeaturedProducts(featuredList.slice(0, 4));

        // Discount Products
        const discounted = products.filter(p => p.originalPrice && p.originalPrice > p.price);
        setDiscountProducts(discounted.slice(0, 4));

        setBanners(bannerList.sort((a, b) => (a.order || 0) - (b.order || 0)));
      } catch (error) {
        console.error('Error fetching home page catalog data:', error);
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, []);

  const filteredProducts = searchTerm 
    ? allProducts.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()))
    : [];

  return (
    <div className="pb-24 bg-white min-h-screen">
      {/* Main Category Navigation - Always Visible */}
      <nav className="relative z-50 bg-white border-b border-zinc-100 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-center h-auto py-2 md:h-14 space-x-4 md:space-x-8 flex-wrap">
            {categories && categories.length > 0 ? (
              categories.map((cat) => (
                <div 
                  key={cat.id} 
                  className="relative h-full flex items-center group"
                  onMouseEnter={() => {
                    if (window.innerWidth >= 1024) setActiveCategory(cat.id);
                  }}
                  onMouseLeave={() => {
                    if (window.innerWidth >= 1024) setActiveCategory(null);
                  }}
                >
                  <button
                    onClick={(e) => {
                      if (window.innerWidth < 1024 && cat.subCategories && cat.subCategories.length > 0) {
                        e.preventDefault();
                        setActiveCategory(activeCategory === cat.id ? null : cat.id);
                      } else {
                        navigate(`/shop?category=${cat.name}`);
                      }
                    }}
                    className={`text-[16px] font-semibold transition-all flex items-center gap-1 py-2 px-1 whitespace-nowrap ${
                      activeCategory === cat.id ? 'text-black' : 'text-zinc-700 hover:text-black'
                    }`}
                  >
                    {cat.name}
                    {cat.subCategories && cat.subCategories.length > 0 && (
                      <ChevronDown size={14} className={`transition-transform duration-200 text-zinc-400 ${activeCategory === cat.id ? 'rotate-180' : ''}`} />
                    )}
                  </button>

                  {/* Sub-categories Dropdown */}
                  <AnimatePresence>
                    {activeCategory === cat.id && cat.subCategories && cat.subCategories.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.2, ease: "easeOut" }}
                        className="absolute top-full left-0 pt-0 w-64 z-50"
                      >
                        <div className="bg-white rounded-b-md shadow-2xl border border-zinc-200 border-t-2 border-t-orange-500 overflow-hidden py-1">
                          {/* "All" link for the category */}
                          <button
                            onClick={() => navigate(`/shop?category=${cat.name}`)}
                            className="w-full text-left px-6 py-3 text-[14px] font-bold text-zinc-800 hover:text-black hover:bg-zinc-50 transition-all flex items-center justify-between group/item"
                          >
                            All {cat.name}
                            <ChevronRight size={14} className="text-zinc-400 group-hover/item:text-black transition-colors" />
                          </button>
                          
                          <div className="h-[1px] bg-zinc-100 mx-4 my-1" />

                          {cat.subCategories.map((sub, subIdx) => (
                            <button
                              key={sub.id || sub.slug || `sub-${subIdx}`}
                              onClick={() => navigate(`/shop?category=${cat.name}&subcategory=${sub.name}`)}
                              className="w-full text-left px-6 py-2.5 text-[14px] font-medium text-zinc-600 hover:text-black hover:bg-zinc-50 transition-all"
                            >
                              {sub.name}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))
            ) : (
              <div className="flex items-center h-full">
                <p className="text-zinc-400 text-xs italic">No categories available</p>
              </div>
            )}
          </div>
        </div>
      </nav>

      <div className="pt-12 space-y-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Carousel Section */}
        <section className="relative overflow-hidden rounded-[3rem] bg-black text-white h-[400px] md:h-[500px] group">
          {banners.length > 0 ? (
            <Swiper
              modules={[Autoplay, Pagination, Navigation]}
              spaceBetween={0}
              slidesPerView={1}
              autoplay={{ delay: 5000, disableOnInteraction: false }}
              pagination={{ 
                clickable: true,
                el: '.custom-pagination',
                bulletClass: 'swiper-pagination-bullet !bg-white/30 !opacity-100 !w-2 !h-2 !transition-all',
                bulletActiveClass: '!bg-white !w-8 !rounded-full'
              }}
              navigation={{
                nextEl: '.swiper-button-next-custom',
                prevEl: '.swiper-button-prev-custom',
              }}
              loop={banners.length > 1}
              className="h-full w-full"
            >
              {banners.map((banner) => (
                <SwiperSlide key={banner.id}>
                  <div className="relative w-full h-full">
                    <img 
                      src={banner.imageUrl} 
                      alt={banner.title}
                      className="w-full h-full object-cover opacity-60"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 p-12 md:p-20 flex flex-col justify-center">
                      <div className="max-w-2xl space-y-4">
                        <motion.h1 
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.8 }}
                          className="text-5xl md:text-7xl font-bold tracking-tight"
                        >
                          {banner.title}
                        </motion.h1>
                        <motion.p 
                          initial={{ opacity: 0, y: 20 }}
                          whileInView={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.2, duration: 0.8 }}
                          className="text-zinc-200 text-xl md:text-2xl font-medium"
                        >
                          {banner.subtitle}
                        </motion.p>
                        {(banner.buttonText || banner.link) && (
                          <motion.div 
                            initial={{ opacity: 0, y: 20 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.4, duration: 0.8 }}
                            className="pt-4"
                          >
                            <Link 
                              to={banner.buttonLink || banner.link || '#'}
                              className="px-8 py-4 bg-white text-black rounded-full font-bold text-sm hover:scale-105 transition-all inline-block"
                            >
                              {banner.buttonText || 'Discover More'}
                            </Link>
                          </motion.div>
                        )}
                      </div>
                    </div>
                  </div>
                </SwiperSlide>
              ))}
              
              {/* Custom Navigation */}
              <button className="swiper-button-prev-custom absolute left-6 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 hidden md:flex">
                <ChevronLeft size={24} />
              </button>
              <button className="swiper-button-next-custom absolute right-6 top-1/2 -translate-y-1/2 z-20 p-3 rounded-full bg-white/10 text-white hover:bg-white/20 backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 hidden md:flex">
                <ChevronRight size={24} />
              </button>

              {/* Custom Pagination Container */}
              <div className="custom-pagination absolute bottom-8 left-12 md:left-20 flex space-x-2 z-20" />
            </Swiper>
          ) : (
            <div className="absolute inset-0 p-12 md:p-20 flex flex-col justify-center">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8 }}
                className="max-w-2xl space-y-4"
              >
                <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
                  Hi {user?.displayName?.split(' ')[0] || 'Guest'},
                </h1>
                <p className="text-zinc-400 text-xl md:text-2xl font-medium">
                  We are ready to offer something special
                </p>
              </motion.div>
            </div>
          )}

          {/* Search and Filters Overlay */}
          <div className="absolute top-8 right-8 flex items-center space-x-4 z-10">
            <AnimatePresence>
              {isSearchOpen && (
                <motion.div
                  initial={{ width: 0, opacity: 0 }}
                  animate={{ width: 'auto', opacity: 1 }}
                  exit={{ width: 0, opacity: 0 }}
                  className="relative"
                >
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-white/10 border-none rounded-full py-2 pl-10 pr-4 text-sm text-white placeholder-white/40 focus:ring-1 focus:ring-white/30 w-48 md:w-64 outline-none backdrop-blur-md"
                  />
                  <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-white/40" />
                </motion.div>
              )}
            </AnimatePresence>
            <button 
              onClick={() => {
                if (isSearchOpen) {
                  setSearchTerm('');
                  setIsSearchOpen(false);
                } else {
                  setIsSearchOpen(true);
                }
              }}
              className={`p-3 rounded-full transition-colors backdrop-blur-md ${isSearchOpen ? 'bg-white text-black' : 'bg-white/10 text-white hover:bg-white/20'}`}
              title="Search Products"
            >
              {isSearchOpen ? <X size={20} /> : <Search size={20} />}
            </button>
          </div>

          {/* Carousel Indicators */}
        </section>

      {/* Product Grid - Search Results or Sections */}
      {searchTerm ? (
        <section>
          <div className="flex justify-between items-end mb-10">
            <h2 className="text-3xl font-bold tracking-tight">Search Results</h2>
          </div>
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-8">
              {filteredProducts.map(product => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-[2rem] border border-zinc-100">
              <Search size={48} className="mx-auto text-zinc-100 mb-4" />
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs">No products found matching "{searchTerm}"</p>
            </div>
          )}
        </section>
      ) : (
        <>
          {/* New Arrivals */}
          <section>
            <div className="flex justify-between items-end mb-10">
              <h2 className="text-3xl font-bold tracking-tight">New Arrivals</h2>
              <Link to="/shop?sort=newest" className="text-sm font-bold text-zinc-500 hover:text-black transition-colors flex items-center space-x-2">
                <span>View All</span>
                <ArrowRight size={16} />
              </Link>
            </div>
            {loading ? (
              <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-8">
                {[...Array(4)].map((_, i) => (
                  <div key={i} className="aspect-square bg-zinc-50 rounded-[1rem] md:rounded-[2rem] animate-pulse"></div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-8">
                {newArrivals.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            )}
          </section>

          {/* Discount Section */}
          {discountProducts.length > 0 && (
            <section className="bg-zinc-50 -mx-4 sm:-mx-6 lg:-mx-8 px-4 sm:px-6 lg:px-8 py-20 rounded-[3rem]">
              <div className="flex justify-between items-end mb-10">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight">Special Offers</h2>
                  <p className="text-zinc-400 font-bold uppercase tracking-widest text-[10px] mt-2">Limited time discounts</p>
                </div>
                <Link to="/shop?sort=discount" className="text-sm font-bold text-zinc-500 hover:text-black transition-colors flex items-center space-x-2">
                  <span>View All</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-8">
                {discountProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* Best Sellers */}
          {bestSellers.length > 0 && (
            <section>
              <div className="flex justify-between items-end mb-10">
                <h2 className="text-3xl font-bold tracking-tight">Best Sellers</h2>
                <Link to="/shop?sort=rating" className="text-sm font-bold text-zinc-500 hover:text-black transition-colors flex items-center space-x-2">
                  <span>View All</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-8">
                {bestSellers.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}

          {/* Featured Products */}
          {featuredProducts.length > 0 && (
            <section>
              <div className="flex justify-between items-end mb-10">
                <h2 className="text-3xl font-bold tracking-tight">Featured Products</h2>
                <Link to="/shop" className="text-sm font-bold text-zinc-500 hover:text-black transition-colors flex items-center space-x-2">
                  <span>View All</span>
                  <ArrowRight size={16} />
                </Link>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-2 lg:grid-cols-4 gap-2 md:gap-8">
                {featuredProducts.map(product => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Banner Section */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="minimal-card bg-zinc-100 p-12 flex flex-col justify-center space-y-6">
          <h3 className="text-4xl font-bold tracking-tight">Premium Collection</h3>
          <p className="text-zinc-500 text-lg">Experience the art of minimalist design with our latest pieces.</p>
          <div>
            <Link to="/shop" className="minimal-button inline-block">
              Shop Now
            </Link>
          </div>
        </div>
        <div className="rounded-[2rem] overflow-hidden h-[400px]">
          <img
            src="https://picsum.photos/seed/minimal-banner/800/600"
            alt="Banner"
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
          />
        </div>
      </section>
    </div>
  </div>
);
};

export default Home;