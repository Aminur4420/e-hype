import React, { useEffect, useState } from 'react';
import { Image as ImageIcon, Plus, Trash2, Save, X, Check, Layout, Edit2, Upload, Search } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { Product } from '../types';
import { fetchProducts } from '../services/storefrontApi';
import {
  createAdminBanner,
  createAdminContentPage,
  deleteAdminBanner,
  fetchAdminBanners,
  fetchContentPageBySlug,
  updateAdminBanner,
  updateAdminContentPage,
} from '../services/settingsContentApi';

interface Banner {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string;
  link: string;
  buttonText?: string;
  buttonLink?: string;
  isActive: boolean;
  order: number;
}

const AdminContent: React.FC = () => {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [homepagePageId, setHomepagePageId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState('');
  const [showProductResults, setShowProductResults] = useState(false);
  const [homepageContent, setHomepageContent] = useState({
    heroTitle: 'Luxury Redefined',
    heroSubtitle: 'Discover the finest collection of luxury items curated for the modern individual.',
    featuredSectionTitle: 'Featured Collections',
    aboutSectionTitle: 'Our Story',
    aboutSectionText: 'E-HYPE was born from a passion for high-energy fashion and the latest trends.',
  });
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editBanner, setEditBanner] = useState<Banner | null>(null);
  const [bannerForm, setBannerForm] = useState<Partial<Banner>>({
    imageUrl: '',
    title: '',
    subtitle: '',
    link: '',
    buttonText: '',
    buttonLink: '',
    isActive: true,
    order: 0
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const bannerList = await fetchAdminBanners();
        const uniqueBanners = Array.from(new Map(bannerList.map(item => [item.id, item])).values());
        setBanners(uniqueBanners.sort((a, b) => (a.order || 0) - (b.order || 0)));

        const productList = await fetchProducts();
        setProducts(productList);

        try {
          const homePage = await fetchContentPageBySlug('home');
          setHomepagePageId(homePage.id);

          if (homePage.contentJson && typeof homePage.contentJson === 'object') {
            setHomepageContent(prev => ({
              ...prev,
              ...(homePage.contentJson as Partial<typeof prev>),
            }));
          }
        } catch (homeError) {
          console.error('Error fetching homepage content:', homeError);
        }
      } catch (error) {
        console.error('Error loading content manager data:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load content manager data');
      } finally {
        setLoading(false);
      }
    };
    void fetchData();
  }, []);

  const handleBannerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const data = {
        ...bannerForm,
        order: Number(bannerForm.order) || 0
      };
      if (editBanner) {
        await updateAdminBanner(editBanner.id, data);
        toast.success('Banner updated');
      } else {
        await createAdminBanner(data);
        toast.success('Banner added');
      }
      setIsModalOpen(false);
      setEditBanner(null);
      // Refresh
      const bannerList = await fetchAdminBanners();
      const uniqueBanners = Array.from(new Map(bannerList.map(item => [item.id, item])).values());
      setBanners(uniqueBanners.sort((a, b) => (a.order || 0) - (b.order || 0)));
    } catch (error) {
      console.error('Error saving banner:', error);
      toast.error(error instanceof Error ? error.message : `Failed to ${editBanner ? 'update' : 'create'} banner`);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 1024 * 1024) { // 1MB limit for Firestore documents
        toast.error('Image size too large (max 1MB for local upload)');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setBannerForm({ ...bannerForm, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleHomeContentSave = async () => {
    try {
      const pagePayload = {
        pageKey: 'homepage',
        title: 'Homepage',
        slug: 'home',
        status: 'published' as const,
        contentJson: homepageContent,
      };

      const savedPage = homepagePageId
        ? await updateAdminContentPage(homepagePageId, pagePayload)
        : await createAdminContentPage(pagePayload);

      setHomepagePageId(savedPage.id);
      toast.success('Homepage content saved');
    } catch (error) {
      console.error('Error saving homepage content:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save homepage content');
    }
  };

  const deleteBanner = async (id: string) => {
    try {
      await deleteAdminBanner(id);
      setBanners(prev => prev.filter(b => b.id !== id));
      toast.success('Banner deleted');
      setDeleteConfirmId(null);
    } catch (error) {
      console.error('Error deleting banner:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete banner');
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Content Management</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Control your website appearance</p>
          </div>
          <button 
            onClick={() => { setEditBanner(null); setBannerForm({ imageUrl: '', title: '', subtitle: '', link: '', buttonText: '', buttonLink: '', isActive: true, order: 0 }); setIsModalOpen(true); }}
            className="px-6 py-3 bg-black text-white rounded-2xl text-sm font-bold flex items-center gap-2 hover:shadow-xl hover:shadow-zinc-200 transition-all"
          >
            <Plus size={18} /> Add Banner
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Banners Section */}
          <div className="lg:col-span-2 space-y-8">
            <div className="flex items-center gap-3">
              <ImageIcon className="text-zinc-400" size={20} />
              <h2 className="text-xl font-bold">Website Banners</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {banners.map((banner) => (
                <div key={banner.id} className="minimal-card bg-white overflow-hidden group">
                  <div className="relative aspect-[16/9] bg-zinc-100">
                    <img src={banner.imageUrl} alt={banner.title} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center gap-4">
                      <button 
                        onClick={() => { setEditBanner(banner); setBannerForm(banner); setIsModalOpen(true); }}
                        className="p-3 bg-white text-black rounded-full hover:scale-110 transition-all"
                      >
                        <Edit2 size={20} />
                      </button>
                      <button 
                        onClick={() => setDeleteConfirmId(banner.id)}
                        className="p-3 bg-white text-red-500 rounded-full hover:scale-110 transition-all"
                      >
                        <Trash2 size={20} />
                      </button>
                    </div>
                  </div>
                  <div className="p-6 space-y-2">
                    <div className="flex justify-between items-center">
                      <h3 className="font-bold">{banner.title}</h3>
                      <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-1 rounded-full ${banner.isActive ? 'bg-green-50 text-green-600' : 'bg-zinc-100 text-zinc-400'}`}>
                        {banner.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-400 line-clamp-1">{banner.subtitle}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Homepage Content Section */}
          <div className="space-y-8">
            <div className="flex items-center gap-3">
              <Layout className="text-zinc-400" size={20} />
              <h2 className="text-xl font-bold">Homepage Text</h2>
            </div>
            <div className="minimal-card bg-white p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Hero Title</label>
                <input
                  type="text"
                  value={homepageContent.heroTitle || ''}
                  onChange={(e) => setHomepageContent({ ...homepageContent, heroTitle: e.target.value })}
                  className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Hero Subtitle</label>
                <textarea
                  value={homepageContent.heroSubtitle || ''}
                  onChange={(e) => setHomepageContent({ ...homepageContent, heroSubtitle: e.target.value })}
                  className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all min-h-[80px]"
                />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Featured Section Title</label>
                <input
                  type="text"
                  value={homepageContent.featuredSectionTitle || ''}
                  onChange={(e) => setHomepageContent({ ...homepageContent, featuredSectionTitle: e.target.value })}
                  className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                />
              </div>
              <button 
                onClick={handleHomeContentSave}
                className="w-full py-4 bg-black text-white rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-zinc-200 transition-all flex items-center justify-center gap-2"
              >
                <Save size={18} /> Save Changes
              </button>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {deleteConfirmId && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setDeleteConfirmId(null)}
                className="absolute inset-0 bg-black/20 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-sm bg-white rounded-[2rem] shadow-2xl p-8 text-center space-y-6"
              >
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                  <Trash2 size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Delete Banner?</h3>
                  <p className="text-zinc-400 text-sm mt-2">This action cannot be undone.</p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setDeleteConfirmId(null)}
                    className="flex-1 py-3 bg-zinc-100 text-black rounded-xl font-bold text-sm hover:bg-zinc-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={() => deleteBanner(deleteConfirmId)}
                    className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold text-sm hover:bg-red-600 transition-all shadow-lg shadow-red-100"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Banner Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setIsModalOpen(false)}
                className="absolute inset-0 bg-black/20 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-xl bg-white rounded-[2.5rem] shadow-2xl p-8 md:p-10 space-y-8 max-h-[90vh] flex flex-col"
              >
                <div className="flex justify-between items-center shrink-0">
                  <h3 className="text-2xl font-bold">{editBanner ? 'Edit' : 'Add'} Banner</h3>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-all">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleBannerSubmit} className="space-y-6 overflow-y-auto pr-2 custom-scrollbar flex-grow">
                  {/* Image Preview Area */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Banner Preview</label>
                    <div className="relative aspect-[21/9] bg-zinc-50 border-2 border-dashed border-zinc-200 rounded-3xl overflow-hidden group flex flex-col items-center justify-center gap-3 transition-all hover:border-black/20">
                      {bannerForm.imageUrl ? (
                        <>
                          <img 
                            src={bannerForm.imageUrl} 
                            alt="Preview" 
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://placehold.co/1200x500?text=Invalid+Image+URL';
                            }}
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-all flex items-center justify-center">
                            <button 
                              type="button"
                              onClick={() => setBannerForm({ ...bannerForm, imageUrl: '' })}
                              className="p-3 bg-white text-red-500 rounded-full hover:scale-110 transition-all shadow-lg"
                            >
                              <Trash2 size={20} />
                            </button>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className="p-6 bg-white rounded-3xl shadow-sm">
                            <ImageIcon className="text-zinc-300" size={40} />
                          </div>
                          <div className="text-center">
                            <p className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">No image selected</p>
                            <p className="text-[8px] text-zinc-300 mt-1">Upload a file or paste a URL below</p>
                          </div>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Image Source (URL or Local File)</label>
                    <div className="flex gap-3">
                      <input
                        required
                        type="url"
                        value={bannerForm.imageUrl || ''}
                        onChange={(e) => setBannerForm({ ...bannerForm, imageUrl: e.target.value })}
                        className="flex-grow px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                        placeholder="https://images.unsplash.com/..."
                      />
                      <label className="shrink-0 px-6 py-4 bg-zinc-100 text-black rounded-2xl text-sm font-bold flex items-center gap-2 hover:bg-zinc-200 transition-all cursor-pointer whitespace-nowrap">
                        <Upload size={18} />
                        <span>Upload</span>
                        <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
                      </label>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Title</label>
                    <input
                      required
                      type="text"
                      value={bannerForm.title || ''}
                      onChange={(e) => setBannerForm({ ...bannerForm, title: e.target.value })}
                      className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Subtitle</label>
                    <input
                      required
                      type="text"
                      value={bannerForm.subtitle || ''}
                      onChange={(e) => setBannerForm({ ...bannerForm, subtitle: e.target.value })}
                      className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Button Text</label>
                      <input
                        type="text"
                        value={bannerForm.buttonText || ''}
                        onChange={(e) => setBannerForm({ ...bannerForm, buttonText: e.target.value })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                        placeholder="e.g. Shop Now"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Button Link</label>
                      <div className="relative">
                        <div className="flex gap-2 mb-2">
                          <button
                            type="button"
                            onClick={() => setBannerForm({ ...bannerForm, buttonLink: '/shop' })}
                            className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl border transition-all ${bannerForm.buttonLink === '/shop' ? 'bg-black text-white border-black' : 'bg-white text-zinc-400 border-zinc-100 hover:border-zinc-300'}`}
                          >
                            Shop Page
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setBannerForm({ ...bannerForm, buttonLink: '' });
                              setProductSearch('');
                            }}
                            className={`flex-1 py-2 text-[10px] font-bold uppercase tracking-widest rounded-xl border transition-all ${bannerForm.buttonLink !== '/shop' && bannerForm.buttonLink ? 'bg-black text-white border-black' : 'bg-white text-zinc-400 border-zinc-100 hover:border-zinc-300'}`}
                          >
                            Custom/Product
                          </button>
                        </div>
                        
                        <div className="relative">
                          <input
                            type="text"
                            value={bannerForm.buttonLink || ''}
                            onChange={(e) => {
                              setBannerForm({ ...bannerForm, buttonLink: e.target.value });
                              setProductSearch(e.target.value);
                              setShowProductResults(true);
                            }}
                            onFocus={() => setShowProductResults(true)}
                            className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all pl-12"
                            placeholder="Search product or enter link..."
                          />
                          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" />
                          
                          {/* Selection Feedback */}
                          {bannerForm.buttonLink?.startsWith('/product/') && (
                            <div className="mt-2 px-4 py-2 bg-emerald-50 rounded-xl flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <Check size={14} className="text-emerald-600" />
                                <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">
                                  Product Linked: {products.find(p => `/product/${p.id}` === bannerForm.buttonLink)?.name || 'Unknown Product'}
                                </span>
                              </div>
                              <button 
                                type="button" 
                                onClick={() => setBannerForm({ ...bannerForm, buttonLink: '' })}
                                className="text-emerald-600 hover:text-emerald-700"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          )}

                          <AnimatePresence>
                            {showProductResults && productSearch.length > 1 && (
                              <motion.div
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: 10 }}
                                className="absolute z-10 w-full mt-2 bg-white border border-zinc-100 rounded-2xl shadow-2xl overflow-hidden max-h-60 overflow-y-auto"
                              >
                                {products
                                  .filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase()))
                                  .map(product => (
                                    <button
                                      key={product.id}
                                      type="button"
                                      onClick={() => {
                                        setBannerForm({ ...bannerForm, buttonLink: `/product/${product.id}` });
                                        setProductSearch(product.name);
                                        setShowProductResults(false);
                                      }}
                                      className="w-full flex items-center gap-4 p-4 hover:bg-zinc-50 transition-all text-left border-b border-zinc-50 last:border-0"
                                    >
                                      <img src={product.images[0]} alt="" className="w-10 h-10 object-cover rounded-lg" />
                                      <div>
                                        <p className="text-sm font-bold">{product.name}</p>
                                        <p className="text-[10px] text-zinc-400 uppercase tracking-widest">{product.category}</p>
                                      </div>
                                    </button>
                                  ))}
                                {products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase())).length === 0 && (
                                  <div className="p-4 text-center text-zinc-400 text-xs">No products found</div>
                                )}
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Display Order</label>
                    <input
                      required
                      type="number"
                      value={bannerForm.order ?? 0}
                      onChange={(e) => setBannerForm({ ...bannerForm, order: Number(e.target.value) })}
                      className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                    />
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                    <input
                      type="checkbox"
                      id="bannerActive"
                      checked={bannerForm.isActive}
                      onChange={(e) => setBannerForm({ ...bannerForm, isActive: e.target.checked })}
                      className="w-5 h-5 rounded-lg accent-black"
                    />
                    <label htmlFor="bannerActive" className="text-sm font-bold">Active Banner</label>
                  </div>
                  <button type="submit" className="w-full py-4 bg-black text-white rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-zinc-200 transition-all flex items-center justify-center gap-2">
                    <Check size={18} /> {editBanner ? 'Update' : 'Create'} Banner
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AdminContent;
