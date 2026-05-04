import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Product, Brand } from '../types';
import ProductCard from '../components/ProductCard';
import { ChevronDown, Search, X, Filter, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

import { useCart } from '../context/CartContext';
import { fetchBrands, fetchProducts } from '../services/storefrontApi';

const PRODUCTS_PER_PAGE = 16;

const Shop: React.FC = () => {
  const { categories: fetchedCategories } = useCart();
  const [searchParams, setSearchParams] = useSearchParams();
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [currentPage, setCurrentPage] = useState(1);
  
  const categories = fetchedCategories;
  const highestProductPrice = allProducts.reduce((max, product) => Math.max(max, product.price || 0), 0);
  const defaultMaxPrice = highestProductPrice > 0
    ? Math.max(5000, Math.ceil(highestProductPrice / 50) * 50)
    : 5000;

  const categoryFilter = searchParams.get('category') || 'All';
  const subcategoryFilter = searchParams.get('subcategory') || 'All';
  const brandFilter = searchParams.get('brand') || 'All';
  const rawSortFilter = searchParams.get('sort') || 'newest';
  const sortFilter = rawSortFilter === 'discount' ? 'newest' : rawSortFilter;
  const discountOnly = searchParams.get('discount') === 'true' || rawSortFilter === 'discount';
  const minPrice = Number(searchParams.get('minPrice')) || 0;
  const maxPrice = searchParams.has('maxPrice')
    ? Number(searchParams.get('maxPrice')) || defaultMaxPrice
    : defaultMaxPrice;
  const showFilters = searchParams.get('showFilters') === 'true';

  const [isFilterOpen, setIsFilterOpen] = useState(showFilters);
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  useEffect(() => {
    const search = searchParams.get('search');
    if (search !== null) {
      setSearchTerm(search);
    }
  }, [searchParams]);

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [results, brandList] = await Promise.all([
          fetchProducts(),
          fetchBrands(),
        ]);

        setAllProducts(results);
        setBrands(brandList);
      } catch (error) {
        console.error('Error fetching shop catalog data:', error);
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, []);

  useEffect(() => {
    let results = [...allProducts];

    // Client-side sorting and searching
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      results = results.filter(p => 
        p.name.toLowerCase().includes(term) ||
        (p.brand && p.brand.toLowerCase().includes(term)) ||
        (p.subcategory && p.subcategory.toLowerCase().includes(term)) ||
        (p.category && p.category.toLowerCase().includes(term))
      );
    }

    // Category Filtering
    if (categoryFilter !== 'All') {
      results = results.filter(p => p.category === categoryFilter);
    }

    // Sub-category Filtering
    if (subcategoryFilter !== 'All') {
      results = results.filter(p => p.subcategory === subcategoryFilter);
    }

    // Brand Filtering
    if (brandFilter !== 'All') {
      results = results.filter(p => p.brand === brandFilter);
    }

    // Price Filtering
    results = results.filter(p => 
      p.price >= minPrice && 
      p.price <= maxPrice
    );

    // Discount Filtering
    if (discountOnly) {
      results = results.filter(p => p.originalPrice && p.originalPrice > p.price);
    }

    if (sortFilter === 'price-low') {
      results.sort((a, b) => a.price - b.price);
    } else if (sortFilter === 'price-high') {
      results.sort((a, b) => b.price - a.price);
    } else if (sortFilter === 'rating') {
      results.sort((a, b) => b.rating - a.rating);
    }

    setProducts(results);
  }, [allProducts, categoryFilter, subcategoryFilter, brandFilter, sortFilter, discountOnly, searchTerm, minPrice, maxPrice]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, categoryFilter, subcategoryFilter, brandFilter, sortFilter, discountOnly, minPrice, maxPrice]);

  const totalPages = Math.max(1, Math.ceil(products.length / PRODUCTS_PER_PAGE));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1);
  const paginatedProducts = products.slice(
    (currentPage - 1) * PRODUCTS_PER_PAGE,
    currentPage * PRODUCTS_PER_PAGE
  );

  // Helper to get counts
  const getCategoryCount = (cat: string) => {
    let base = [...allProducts];
    if (searchTerm) base = base.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    base = base.filter(p => p.price >= minPrice && p.price <= maxPrice);
    if (cat === 'All') return base.length;
    return base.filter(p => p.category === cat).length;
  };

  const getSubCategoryCount = (sub: string) => {
    let base = [...allProducts];
    if (searchTerm) base = base.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    if (categoryFilter !== 'All') base = base.filter(p => p.category === categoryFilter);
    base = base.filter(p => p.price >= minPrice && p.price <= maxPrice);
    if (sub === 'All') return base.length;
    return base.filter(p => p.subcategory === sub).length;
  };

  const getBrandCount = (brand: string) => {
    let base = [...allProducts];
    if (searchTerm) base = base.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    if (categoryFilter !== 'All') base = base.filter(p => p.category === categoryFilter);
    if (discountOnly) base = base.filter(p => p.originalPrice && p.originalPrice > p.price);
    base = base.filter(p => p.price >= minPrice && p.price <= maxPrice);
    if (brand === 'All') return base.length;
    return base.filter(p => p.brand === brand).length;
  };

  const getDiscountCount = () => {
    let base = [...allProducts];
    if (searchTerm) base = base.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase()));
    if (categoryFilter !== 'All') base = base.filter(p => p.category === categoryFilter);
    base = base.filter(p => p.price >= minPrice && p.price <= maxPrice);
    return base.filter(p => p.originalPrice && p.originalPrice > p.price).length;
  };

  const updateFilters = (updates: Record<string, string>) => {
    const newParams = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) newParams.set(key, value);
      else newParams.delete(key);
    });
    setSearchParams(newParams);
  };

  const clearDiscountFilter = () => {
    updateFilters({
      discount: '',
      sort: rawSortFilter === 'discount' ? 'newest' : searchParams.get('sort') || '',
    });
  };

  const FilterContent = () => (
    <div className="space-y-10">
      {/* Special Offers Toggle */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-widest">Offers</h3>
        <button
          onClick={() => discountOnly ? clearDiscountFilter() : updateFilters({ discount: 'true' })}
          className={`w-full flex items-center justify-between px-5 py-4 rounded-2xl border transition-all ${discountOnly ? 'bg-orange-50 border-orange-200 text-orange-600' : 'bg-zinc-50 border-zinc-100 text-zinc-600 hover:border-zinc-200'}`}
        >
          <div className="flex items-center gap-3">
            <div className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all ${discountOnly ? 'bg-orange-500 border-orange-500' : 'bg-white border-zinc-200'}`}>
              {discountOnly && <Check size={12} className="text-white" />}
            </div>
            <span className="text-xs font-bold uppercase tracking-widest">Discounted Only</span>
          </div>
          <span className="text-[10px] font-bold">{getDiscountCount()}</span>
        </button>
      </div>

      {/* Categories */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-widest flex items-center justify-between">
          Categories
          <span className="text-[10px] text-zinc-400">{categories.length}</span>
        </h3>
        <div className="space-y-2">
          <button
            onClick={() => updateFilters({ category: 'All', subcategory: 'All' })}
            className={`w-full text-left px-4 py-2 rounded-xl text-xs font-medium transition-all ${categoryFilter === 'All' ? 'bg-black text-white' : 'hover:bg-zinc-100 text-zinc-600'}`}
          >
            All Categories ({getCategoryCount('All')})
          </button>
          {categories.map(cat => (
            <div 
              key={cat.id}
              className="space-y-1"
              onMouseEnter={() => { if (window.innerWidth >= 1024) setHoveredCategory(cat.id); }}
              onMouseLeave={() => { if (window.innerWidth >= 1024) setHoveredCategory(null); }}
            >
              <button
                onClick={() => updateFilters({ category: cat.name, subcategory: 'All' })}
                className={`w-full text-left px-4 py-2 rounded-xl text-xs font-medium transition-all ${categoryFilter === cat.name ? 'bg-black text-white' : 'hover:bg-zinc-100 text-zinc-600'}`}
              >
                {cat.name} ({getCategoryCount(cat.name)})
              </button>
              
              {/* Sub-categories on Hover (PC) or if Selected */}
              <AnimatePresence>
                {(hoveredCategory === cat.id || (categoryFilter === cat.name && window.innerWidth < 1024)) && cat.subCategories && cat.subCategories.length > 0 && (
                  <motion.div
                    key={`${cat.id}-subs`}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="pl-4 space-y-1 overflow-hidden"
                  >
                    {cat.subCategories.map((sub, subIdx) => (
                      <button
                        key={sub.id || `sub-${cat.id}-${subIdx}`}
                        onClick={() => updateFilters({ subcategory: sub.name })}
                        className={`w-full text-left px-4 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${subcategoryFilter === sub.name ? 'text-black' : 'text-zinc-400 hover:text-black'}`}
                      >
                        {sub.name} ({getSubCategoryCount(sub.name)})
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>

      {/* Brands */}
      <div className="space-y-4">
        <h3 className="text-sm font-bold uppercase tracking-widest">Brands</h3>
        <div className="relative">
          <select
            className="minimal-input appearance-none pr-12 cursor-pointer bg-white w-full text-xs font-medium"
            value={brandFilter}
            onChange={(e) => updateFilters({ brand: e.target.value })}
          >
            <option value="All">All Brands ({getBrandCount('All')})</option>
            {brands.map(brand => (
              <option key={brand.id} value={brand.name}>
                {brand.name} ({getBrandCount(brand.name)})
              </option>
            ))}
          </select>
          <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400" size={16} />
        </div>
      </div>

      {/* Price Range */}
      <div className="space-y-6">
        <h3 className="text-sm font-bold uppercase tracking-widest">Price Range</h3>
        <div className="space-y-4">
          <div className="flex justify-between text-xs font-bold text-zinc-400">
            <span>TK {minPrice}</span>
            <span>TK {maxPrice}</span>
          </div>
          <input 
            type="range" 
            min="0" 
            max={defaultMaxPrice}
            step="50"
            value={maxPrice}
            onChange={(e) => updateFilters({ maxPrice: e.target.value })}
            className="w-full accent-black"
          />
          <div className="flex gap-4">
            <div className="flex-grow space-y-1">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Min</label>
              <input 
                type="number" 
                value={minPrice}
                onChange={(e) => updateFilters({ minPrice: e.target.value })}
                className="w-full bg-zinc-50 border-none rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black"
              />
            </div>
            <div className="flex-grow space-y-1">
              <label className="text-[10px] font-bold uppercase text-zinc-400">Max</label>
              <input 
                type="number" 
                value={maxPrice}
                onChange={(e) => updateFilters({ maxPrice: e.target.value })}
                className="w-full bg-zinc-50 border-none rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Active Filters Summary */}
      <div className="space-y-6 pt-6 border-t border-zinc-100">
        <h3 className="text-sm font-bold uppercase tracking-widest">Active Filters</h3>
        <div className="flex flex-wrap gap-2">
          {categoryFilter !== 'All' && (
            <span className="px-3 py-1 bg-zinc-50 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
              {categoryFilter}
              <X size={12} className="cursor-pointer" onClick={() => updateFilters({ category: 'All', subcategory: 'All' })} />
            </span>
          )}
          {subcategoryFilter !== 'All' && (
            <span className="px-3 py-1 bg-zinc-50 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
              {subcategoryFilter}
              <X size={12} className="cursor-pointer" onClick={() => updateFilters({ subcategory: 'All' })} />
            </span>
          )}
          {brandFilter !== 'All' && (
            <span className="px-3 py-1 bg-zinc-50 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
              {brandFilter}
              <X size={12} className="cursor-pointer" onClick={() => updateFilters({ brand: 'All' })} />
            </span>
          )}
          {discountOnly && (
            <span className="px-3 py-1 bg-orange-50 text-orange-600 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
              Discounted
              <X size={12} className="cursor-pointer" onClick={clearDiscountFilter} />
            </span>
          )}
          {(minPrice > 0 || maxPrice < defaultMaxPrice) && (
            <span className="px-3 py-1 bg-zinc-50 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center gap-2">
              TK {minPrice} - TK {maxPrice}
              <X size={12} className="cursor-pointer" onClick={() => updateFilters({ minPrice: '', maxPrice: '' })} />
            </span>
          )}
          <button 
            onClick={() => {
              setSearchParams({ category: 'All', sort: 'newest' });
              setSearchTerm('');
            }}
            className="text-[10px] font-bold uppercase tracking-widest text-red-500 hover:underline"
          >
            Clear All
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center space-y-8 md:space-y-0">
        <div className="space-y-2">
          <h1 className="text-4xl font-bold tracking-tight">The Shop</h1>
          <p className="text-zinc-400 text-sm font-bold uppercase tracking-widest">Showing {products.length} products</p>
        </div>

        <div className="flex flex-wrap items-center gap-4 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-grow md:flex-grow-0">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" size={18} />
            <input
              type="text"
              placeholder="Search products..."
              className="minimal-input !pl-16 w-full md:w-64"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-black">
                <X size={16} />
              </button>
            )}
          </div>

          {/* Sort */}
          <div className="relative">
            <select
              className="minimal-input appearance-none pr-12 cursor-pointer bg-white"
              value={sortFilter}
              onChange={(e) => updateFilters({ sort: e.target.value })}
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Top Rated</option>
            </select>
            <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-zinc-400" size={16} />
          </div>

          {/* Filter Toggle (Mobile Only) */}
          <button 
            onClick={() => setIsFilterOpen(!isFilterOpen)}
            className={`minimal-button px-6 flex items-center gap-2 md:hidden ${isFilterOpen ? 'bg-black text-white' : ''}`}
          >
            <Filter size={18} />
            Filters
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-[280px_1fr] gap-12 items-start">
        {/* Sidebar Filter (PC/Tablet) */}
        <aside className="hidden md:block sticky top-32 bg-white rounded-[2rem] border border-zinc-100 p-8">
          <FilterContent />
        </aside>

        {/* Mobile Filter Panel */}
        <AnimatePresence>
          {isFilterOpen && (
            <motion.div 
              key="mobile-filter-panel"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="md:hidden bg-white rounded-[2rem] border border-zinc-100 p-8 overflow-hidden"
            >
              <FilterContent />
            </motion.div>
          )}
        </AnimatePresence>

        <div className="space-y-12">
          {loading ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-8">
              {[...Array(PRODUCTS_PER_PAGE)].map((_, i) => (
                <div key={i} className="aspect-square bg-white rounded-[1rem] md:rounded-[2rem] border border-zinc-100 animate-pulse"></div>
              ))}
            </div>
          ) : products.length > 0 ? (
            <div className="space-y-10">
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2 md:gap-8">
                {paginatedProducts.map(product => (
                  <ProductCard key={product.id} product={product} hideDescription />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 md:gap-3">
                  <button
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage === 1}
                    className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-2xl border border-zinc-100 bg-white text-zinc-400 hover:text-black hover:border-zinc-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={18} />
                  </button>

                  <div className="flex items-center gap-2">
                    {pageNumbers.map((pageNumber) => (
                      <button
                        key={pageNumber}
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`min-w-[2.5rem] h-10 md:min-w-[3rem] md:h-12 px-3 rounded-2xl text-xs md:text-sm font-bold transition-all ${
                          currentPage === pageNumber
                            ? 'bg-black text-white'
                            : 'bg-white border border-zinc-100 text-zinc-500 hover:text-black hover:border-zinc-200'
                        }`}
                      >
                        {pageNumber}
                      </button>
                    ))}
                  </div>

                  <button
                    onClick={() => setCurrentPage((page) => Math.min(totalPages, page + 1))}
                    disabled={currentPage === totalPages}
                    className="w-10 h-10 md:w-12 md:h-12 flex items-center justify-center rounded-2xl border border-zinc-100 bg-white text-zinc-400 hover:text-black hover:border-zinc-200 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-32 bg-white rounded-[3rem] border border-zinc-100">
              <Search size={64} className="mx-auto text-zinc-100 mb-6" />
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-sm mb-8">No products found matching your criteria.</p>
              <button
                onClick={() => { 
                  setSearchTerm(''); 
                  setSearchParams({ category: 'All', sort: 'newest' }); 
                }}
                className="minimal-button px-12"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Shop;
