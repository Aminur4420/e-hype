import React, { useEffect, useState } from 'react';
import { Discount, DiscountType, Category, Product } from '../types';
import { Tag, Plus, Trash2, Edit2, Search, X, Check, Calendar, Users, Package, Layers, Percent, Gift, Truck, Zap, ShoppingCart, PowerOff } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { fetchCategories, fetchProducts } from '../services/storefrontApi';
import {
  createAdminDiscount,
  deleteAdminDiscount,
  fetchAdminDiscounts,
  updateAdminDiscount,
} from '../services/discountsApi';

const AdminDiscounts: React.FC = () => {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isTurnOffModalOpen, setIsTurnOffModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editItem, setEditItem] = useState<Discount | null>(null);
  const [categorySearch, setCategorySearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [formData, setFormData] = useState<Partial<Discount>>({
    type: DiscountType.PERCENTAGE,
    value: 0,
    description: '',
    isActive: true,
    rules: { minPurchase: 0 },
    target: { type: 'all' }
  });

  const sortDiscounts = (items: Discount[]) => {
    return [...items].sort((a, b) => a.type.localeCompare(b.type));
  };

  const loadDiscountDependencies = async () => {
    const [discountList, categoryList, productList] = await Promise.all([
      fetchAdminDiscounts(),
      fetchCategories(),
      fetchProducts(),
    ]);

    setDiscounts(sortDiscounts(discountList));
    setCategories(categoryList);
    setProducts(productList);
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        await loadDiscountDependencies();
      } catch (error) {
        console.error('Error loading discounts:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load discounts');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        const updatedDiscount = await updateAdminDiscount(editItem.id, formData);
        setDiscounts((prev) => sortDiscounts(prev.map((discount) => (
          discount.id === updatedDiscount.id ? updatedDiscount : discount
        ))));
        toast.success('Discount updated successfully');
      } else {
        const createdDiscount = await createAdminDiscount(formData);
        setDiscounts((prev) => sortDiscounts([...prev, createdDiscount]));
        toast.success('Discount created successfully');
      }
      setIsModalOpen(false);
      setEditItem(null);
    } catch (error) {
      console.error('Error saving discount:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to save discount');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAdminDiscount(id);
      setDiscounts(prev => prev.filter(d => d.id !== id));
      toast.success('Discount deleted');
      setDeleteConfirmId(null);
    } catch (error) {
      console.error('Error deleting discount:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to delete discount');
    }
  };

  const handleTurnOffAll = async () => {
    const activeDiscounts = discounts.filter(d => d.isActive);
    if (activeDiscounts.length === 0) {
      toast.info('No active discounts to turn off');
      setIsTurnOffModalOpen(false);
      return;
    }

    setLoading(true);
    try {
      const updatedDiscounts = await Promise.all(
        activeDiscounts.map((discount) => updateAdminDiscount(discount.id, { ...discount, isActive: false }))
      );
      
      const updatedById = new Map(updatedDiscounts.map((discount) => [discount.id, discount]));
      setDiscounts(prev => sortDiscounts(prev.map((discount) => updatedById.get(discount.id) || discount)));
      toast.success('All discounts have been turned off');
      setIsTurnOffModalOpen(false);
    } catch (error) {
      console.error('Error turning off discounts:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to turn off discounts');
    } finally {
      setLoading(false);
    }
  };

  const getIcon = (type: DiscountType) => {
    switch (type) {
      case DiscountType.PERCENTAGE: return <Percent size={16} />;
      case DiscountType.FIXED_AMOUNT: return <span className="font-bold">TK</span>;
      case DiscountType.COUPON: return <Gift size={16} />;
      case DiscountType.FREE_SHIPPING: return <Truck size={16} />;
      case DiscountType.FLASH_SALE: return <Zap size={16} />;
      case DiscountType.BOGO: return <Package size={16} />;
      case DiscountType.CART_BASED: return <ShoppingCart size={16} />;
      default: return <Tag size={16} />;
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Discounts & Offers</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Manage your promotional campaigns</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => setIsTurnOffModalOpen(true)}
              className="px-6 py-3 bg-white border border-zinc-100 text-red-500 rounded-2xl text-sm font-bold flex items-center gap-2 hover:bg-red-50 transition-all"
            >
              <PowerOff size={18} /> Turn Off All
            </button>
            <button 
              onClick={() => { 
                setEditItem(null); 
                setFormData({ type: DiscountType.PERCENTAGE, value: 0, description: '', isActive: true, rules: { minPurchase: 0 }, target: { type: 'all' } }); 
                setCategorySearch('');
                setProductSearch('');
                setIsModalOpen(true); 
              }}
              className="px-6 py-3 bg-black text-white rounded-2xl text-sm font-bold flex items-center gap-2 hover:shadow-xl hover:shadow-zinc-200 transition-all"
            >
              <Plus size={18} /> Create Discount
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {discounts.map((discount) => (
            <motion.div 
              layout
              key={discount.id} 
              className="minimal-card bg-white p-6 space-y-6 hover:shadow-xl hover:shadow-zinc-100 transition-all group"
            >
              <div className="flex justify-between items-start">
                  <div className={`p-3 rounded-2xl ${discount.isActive ? 'bg-zinc-100 text-black' : 'bg-zinc-50 text-zinc-300'} font-bold text-sm`}>
                    {discount.type === DiscountType.FIXED_AMOUNT ? 'TK' : getIcon(discount.type)}
                  </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={() => { 
                      setEditItem(discount); 
                      setFormData({
                        ...discount,
                        rules: discount.rules || { minPurchase: 0 },
                        target: discount.target || { type: 'all' }
                      }); 
                      setCategorySearch('');
                      setProductSearch('');
                      setIsModalOpen(true); 
                    }}
                    className="p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => setDeleteConfirmId(discount.id)}
                    className="p-2 hover:bg-red-50 rounded-xl transition-all text-zinc-400 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold">{discount.type.replace(/_/g, ' ')}</h3>
                  {!discount.isActive && <span className="text-[8px] font-bold uppercase tracking-widest bg-zinc-100 text-zinc-400 px-2 py-1 rounded-full">Inactive</span>}
                </div>
                <p className="text-sm text-zinc-400 mt-1">{discount.description}</p>
              </div>

              <div className="pt-4 border-t border-zinc-50 flex justify-between items-center">
                <div className="text-2xl font-bold">
                  {discount.type === DiscountType.PERCENTAGE ? `${discount.value}%` : `TK ${discount.value}`}
                  <span className="text-xs text-zinc-400 font-bold uppercase tracking-widest ml-2">OFF</span>
                </div>
                {discount.code && (
                  <div className="px-3 py-1.5 bg-zinc-50 border border-dashed border-zinc-200 rounded-lg text-xs font-mono font-bold">
                    {discount.code}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-1 bg-zinc-50 text-zinc-500 rounded-md flex items-center gap-1">
                  <Calendar size={10} /> {discount.rules?.expiryDate ? new Date(discount.rules.expiryDate).toLocaleDateString() : 'No Expiry'}
                </span>
                <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-1 bg-zinc-50 text-zinc-500 rounded-md flex items-center gap-1">
                  <Users size={10} /> {discount.target?.type || 'all'}
                </span>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Modal */}
        <AnimatePresence>
          {isModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
              <motion.div 
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={() => setIsModalOpen(false)}
                className="fixed inset-0 bg-black/20 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-8 my-8 space-y-8"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold">{editItem ? 'Edit' : 'Create'} Discount</h3>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-all">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Type</label>
                      <select
                        value={formData.type}
                        onChange={(e) => setFormData({ ...formData, type: e.target.value as DiscountType })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                      >
                        {Object.values(DiscountType).map(t => (
                          <option key={t} value={t}>{t.replace(/_/g, ' ')}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Value ({formData.type === DiscountType.PERCENTAGE ? '%' : 'TK'})</label>
                      <input
                        required
                        type="number"
                        value={formData.value}
                        onChange={(e) => setFormData({ ...formData, value: Number(e.target.value) })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Coupon Code (Optional)</label>
                      <input
                        type="text"
                        value={formData.code || ''}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all font-mono"
                        placeholder="SUMMER20"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Description</label>
                      <textarea
                        required
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all min-h-[100px]"
                      />
                    </div>
                  </div>

                  <div className="space-y-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Target Selection</label>
                      <select
                        value={formData.target?.type}
                        onChange={(e) => setFormData({ ...formData, target: { ...(formData.target || { type: 'all', ids: [] }), type: e.target.value as any, ids: [] } })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                      >
                        <option value="all">All Store</option>
                        <option value="category">Specific Categories</option>
                        <option value="product">Specific Products</option>
                        <option value="user">Specific Users</option>
                      </select>
                    </div>

                    {formData.target?.type === 'category' && (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center ml-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Select Categories</label>
                          <div className="relative">
                            <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
                            <input 
                              type="text" 
                              placeholder="Search..." 
                              value={categorySearch}
                              onChange={(e) => setCategorySearch(e.target.value)}
                              className="pl-7 pr-3 py-1 bg-zinc-100 border-none rounded-lg text-[10px] focus:ring-1 focus:ring-black outline-none w-32"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 p-4 bg-zinc-50 rounded-2xl border border-zinc-100 max-h-40 overflow-y-auto">
                          {categories.filter(c => c.name.toLowerCase().includes(categorySearch.toLowerCase())).map(cat => (
                            <button
                              key={cat.id}
                              type="button"
                              onClick={() => {
                                const currentTarget = formData.target || { type: 'category', ids: [] };
                                const ids = currentTarget.ids || [];
                                const newIds = ids.includes(cat.id) ? ids.filter(id => id !== cat.id) : [...ids, cat.id];
                                setFormData({ ...formData, target: { ...currentTarget, ids: newIds } });
                              }}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                                formData.target?.ids?.includes(cat.id) ? 'bg-black text-white' : 'bg-white text-zinc-400 border border-zinc-100'
                              }`}
                            >
                              {cat.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {formData.target?.type === 'product' && (
                      <div className="space-y-2">
                        <div className="flex justify-between items-center ml-1">
                          <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400">Select Products</label>
                          <div className="relative">
                            <Search size={12} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-400" />
                            <input 
                              type="text" 
                              placeholder="Search..." 
                              value={productSearch}
                              onChange={(e) => setProductSearch(e.target.value)}
                              className="pl-7 pr-3 py-1 bg-zinc-100 border-none rounded-lg text-[10px] focus:ring-1 focus:ring-black outline-none w-32"
                            />
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-2 p-4 bg-zinc-50 rounded-2xl border border-zinc-100 max-h-40 overflow-y-auto">
                          {products.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase())).map(prod => (
                            <button
                              key={prod.id}
                              type="button"
                              onClick={() => {
                                const currentTarget = formData.target || { type: 'product', ids: [] };
                                const ids = currentTarget.ids || [];
                                const newIds = ids.includes(prod.id) ? ids.filter(id => id !== prod.id) : [...ids, prod.id];
                                setFormData({ ...formData, target: { ...currentTarget, ids: newIds } });
                              }}
                              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-widest transition-all ${
                                formData.target?.ids?.includes(prod.id) ? 'bg-black text-white' : 'bg-white text-zinc-400 border border-zinc-100'
                              }`}
                            >
                              {prod.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Min Purchase (TK)</label>
                        <input
                          type="number"
                          value={formData.rules?.minPurchase || 0}
                          onChange={(e) => setFormData({ ...formData, rules: { ...(formData.rules || {}), minPurchase: Number(e.target.value) } })}
                          className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Max Discount (TK)</label>
                        <input
                          type="number"
                          value={formData.rules?.maxDiscount || 0}
                          onChange={(e) => setFormData({ ...formData, rules: { ...(formData.rules || {}), maxDiscount: Number(e.target.value) } })}
                          className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Expiry Date</label>
                      <input
                        type="date"
                        value={formData.rules?.expiryDate ? new Date(formData.rules.expiryDate).toISOString().split('T')[0] : ''}
                        onChange={(e) => setFormData({ ...formData, rules: { ...(formData.rules || {}), expiryDate: e.target.value ? new Date(e.target.value).toISOString() : undefined } })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                      />
                    </div>

                    <div className="flex items-center gap-3 p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                      <input
                        type="checkbox"
                        id="isActive"
                        checked={formData.isActive}
                        onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                        className="w-5 h-5 rounded-lg accent-black"
                      />
                      <label htmlFor="isActive" className="text-sm font-bold">Active Discount</label>
                    </div>
                  </div>

                  <div className="md:col-span-2 pt-4">
                    <button type="submit" className="w-full py-5 bg-black text-white rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-zinc-200 transition-all flex items-center justify-center gap-2">
                      <Check size={18} /> {editItem ? 'Update' : 'Create'} Discount Campaign
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {deleteConfirmId && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm p-8 text-center space-y-6 border border-zinc-100"
              >
                <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                  <Trash2 size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Delete Discount?</h3>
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
                    onClick={() => handleDelete(deleteConfirmId)}
                    className="flex-1 py-3 bg-red-500 text-white rounded-xl font-bold text-sm hover:bg-red-600 transition-all shadow-lg shadow-red-100"
                  >
                    Delete
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Turn Off All Confirmation Modal */}
        <AnimatePresence>
          {isTurnOffModalOpen && (
            <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm p-8 text-center space-y-6 border border-zinc-100"
              >
                <div className="w-16 h-16 bg-orange-50 text-orange-500 rounded-full flex items-center justify-center mx-auto">
                  <PowerOff size={32} />
                </div>
                <div>
                  <h3 className="text-xl font-bold">Turn Off All?</h3>
                  <p className="text-zinc-400 text-sm mt-2">This will deactivate all currently active discounts.</p>
                </div>
                <div className="flex gap-3">
                  <button 
                    onClick={() => setIsTurnOffModalOpen(false)}
                    className="flex-1 py-3 bg-zinc-100 text-black rounded-xl font-bold text-sm hover:bg-zinc-200 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    onClick={handleTurnOffAll}
                    className="flex-1 py-3 bg-black text-white rounded-xl font-bold text-sm hover:bg-zinc-800 transition-all shadow-lg shadow-zinc-100"
                  >
                    Turn Off
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AdminDiscounts;
