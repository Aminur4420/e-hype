import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { Category, Brand } from '../types';
import { Layers, Plus, Trash2, Edit2, Search, X, Check, Tag } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

const AdminCategories: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalType, setModalType] = useState<'category' | 'brand'>('category');
  const [editItem, setEditItem] = useState<any>(null);
  const [categorySearch, setCategorySearch] = useState('');
  const [brandSearch, setBrandSearch] = useState('');
  const [formData, setFormData] = useState<{ name: string; description: string; slug: string; subCategories: { id: string; name: string; slug: string }[] }>({ 
    name: '', 
    description: '', 
    slug: '', 
    subCategories: [] 
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const catSnap = await getDocs(query(collection(db, 'categories'), orderBy('name')));
        const brandSnap = await getDocs(query(collection(db, 'brands'), orderBy('name')));
        setCategories(catSnap.docs.map(d => ({ ...d.data(), id: d.id } as Category)));
        setBrands(brandSnap.docs.map(d => ({ ...d.data(), id: d.id } as Brand)));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'categories/brands');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const collectionName = modalType === 'category' ? 'categories' : 'brands';
    try {
      const dataToSave = modalType === 'category' ? formData : { name: formData.name, description: formData.description, slug: formData.slug };
      if (editItem) {
        await updateDoc(doc(db, collectionName, editItem.id), dataToSave);
        toast.success(`${modalType} updated successfully`);
      } else {
        await addDoc(collection(db, collectionName), dataToSave);
        toast.success(`${modalType} added successfully`);
      }
      setIsModalOpen(false);
      setEditItem(null);
      setFormData({ name: '', description: '', slug: '', subCategories: [] });
      // Refresh data
      const snap = await getDocs(query(collection(db, collectionName), orderBy('name')));
      if (modalType === 'category') {
        setCategories(snap.docs.map(d => ({ ...d.data(), id: d.id } as Category)));
      } else {
        setBrands(snap.docs.map(d => ({ ...d.data(), id: d.id } as Brand)));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, collectionName);
    }
  };

  const addSubCategory = () => {
    setFormData({
      ...formData,
      subCategories: [...formData.subCategories, { id: Date.now().toString(), name: '', slug: '' }]
    });
  };

  const removeSubCategory = (index: number) => {
    setFormData({
      ...formData,
      subCategories: formData.subCategories.filter((_, i) => i !== index)
    });
  };

  const updateSubCategory = (index: number, field: 'name' | 'slug', value: string) => {
    const newSubCats = [...formData.subCategories];
    newSubCats[index] = { ...newSubCats[index], [field]: value };
    if (field === 'name') {
      newSubCats[index].slug = value.toLowerCase().replace(/\s+/g, '-');
    }
    setFormData({ ...formData, subCategories: newSubCats });
  };

  const handleDelete = async (id: string, type: 'category' | 'brand') => {
    if (!window.confirm(`Are you sure you want to delete this ${type}?`)) return;
    const collectionName = type === 'category' ? 'categories' : 'brands';
    try {
      await deleteDoc(doc(db, collectionName, id));
      toast.success(`${type} deleted`);
      if (type === 'category') {
        setCategories(prev => prev.filter(c => c.id !== id));
      } else {
        setBrands(prev => prev.filter(b => b.id !== id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `${collectionName}/${id}`);
    }
  };

  const filteredCategories = categories.filter(c => 
    c.name.toLowerCase().includes(categorySearch.toLowerCase())
  );

  const filteredBrands = brands.filter(b => 
    b.name.toLowerCase().includes(brandSearch.toLowerCase())
  );

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Categories & Brands</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Organize your product catalog</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <button 
              onClick={() => { setModalType('category'); setEditItem(null); setFormData({ name: '', description: '', slug: '', subCategories: [] }); setIsModalOpen(true); }}
              className="px-6 py-3 bg-black text-white rounded-2xl text-sm font-bold flex items-center gap-2 hover:shadow-xl hover:shadow-zinc-200 transition-all"
            >
              <Plus size={18} /> Add Category
            </button>
            <button 
              onClick={() => { setModalType('brand'); setEditItem(null); setFormData({ name: '', description: '', slug: '', subCategories: [] }); setIsModalOpen(true); }}
              className="px-6 py-3 bg-white text-black border border-zinc-100 rounded-2xl text-sm font-bold flex items-center gap-2 hover:shadow-xl hover:shadow-zinc-100 transition-all"
            >
              <Plus size={18} /> Add Brand
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          {/* Categories Section */}
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Layers className="text-zinc-400" size={20} />
                <h2 className="text-xl font-bold">Categories</h2>
              </div>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
                <input 
                  type="text"
                  placeholder="Search categories..."
                  value={categorySearch}
                  onChange={(e) => setCategorySearch(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-white border border-zinc-100 rounded-xl text-xs focus:ring-1 focus:ring-black transition-all w-48"
                />
              </div>
            </div>
            <div className="minimal-card bg-white overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Sub-categories</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {filteredCategories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-zinc-50 transition-all">
                      <td className="px-6 py-5 text-sm font-bold">{cat.name}</td>
                      <td className="px-6 py-5">
                        <div className="flex flex-wrap gap-1">
                          {cat.subCategories && cat.subCategories.length > 0 ? (
                            cat.subCategories.slice(0, 3).map((sub, i) => (
                              <span key={i} className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 bg-zinc-100 text-zinc-500 rounded-md">
                                {sub.name}
                              </span>
                            ))
                          ) : (
                            <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-300">None</span>
                          )}
                          {cat.subCategories && cat.subCategories.length > 3 && (
                            <span className="text-[9px] font-bold uppercase tracking-widest px-2 py-0.5 bg-zinc-100 text-zinc-500 rounded-md">
                              +{cat.subCategories.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => { setModalType('category'); setEditItem(cat); setFormData({ name: cat.name, description: cat.description || '', slug: cat.slug, subCategories: cat.subCategories || [] }); setIsModalOpen(true); }}
                            className="p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(cat.id, 'category')}
                            className="p-2 hover:bg-red-50 rounded-xl transition-all text-zinc-400 hover:text-red-500"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredCategories.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-10 text-center text-zinc-400 text-sm italic">No categories found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Brands Section */}
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-3">
                <Tag className="text-zinc-400" size={20} />
                <h2 className="text-xl font-bold">Brands</h2>
              </div>
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={14} />
                <input 
                  type="text"
                  placeholder="Search brands..."
                  value={brandSearch}
                  onChange={(e) => setBrandSearch(e.target.value)}
                  className="pl-10 pr-4 py-2 bg-white border border-zinc-100 rounded-xl text-xs focus:ring-1 focus:ring-black transition-all w-48"
                />
              </div>
            </div>
            <div className="minimal-card bg-white overflow-hidden">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                    <th className="px-6 py-4">Name</th>
                    <th className="px-6 py-4">Slug</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {filteredBrands.map((brand) => (
                    <tr key={brand.id} className="hover:bg-zinc-50 transition-all">
                      <td className="px-6 py-5 text-sm font-bold">{brand.name}</td>
                      <td className="px-6 py-5 text-xs text-zinc-400 font-mono">{brand.slug}</td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => { setModalType('brand'); setEditItem(brand); setFormData({ name: brand.name, description: brand.description || '', slug: brand.slug, subCategories: [] }); setIsModalOpen(true); }}
                            className="p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button 
                            onClick={() => handleDelete(brand.id, 'brand')}
                            className="p-2 hover:bg-red-50 rounded-xl transition-all text-zinc-400 hover:text-red-500"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredBrands.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-6 py-10 text-center text-zinc-400 text-sm italic">No brands found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal */}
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
                className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-8 space-y-8 max-h-[90vh] overflow-y-auto"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold">{editItem ? 'Edit' : 'Add'} {modalType}</h3>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-all">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Name</label>
                      <input
                        required
                        type="text"
                        value={formData.name || ''}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Slug</label>
                      <input
                        required
                        type="text"
                        value={formData.slug || ''}
                        onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                        className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all font-mono"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Description (Optional)</label>
                    <textarea
                      value={formData.description || ''}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all min-h-[80px]"
                    />
                  </div>

                  {modalType === 'category' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Sub-categories</label>
                        <button 
                          type="button"
                          onClick={addSubCategory}
                          className="text-[10px] font-bold uppercase tracking-widest text-black hover:underline flex items-center gap-1"
                        >
                          <Plus size={12} /> Add Sub-category
                        </button>
                      </div>
                      <div className="space-y-3">
                        {formData.subCategories.map((sub, index) => (
                          <div key={sub.id || index} className="flex gap-3 items-center bg-zinc-50 p-4 rounded-2xl border border-zinc-100">
                            <div className="flex-grow grid grid-cols-1 md:grid-cols-2 gap-3">
                              <input
                                required
                                placeholder="Sub-category Name"
                                type="text"
                                value={sub.name || ''}
                                onChange={(e) => updateSubCategory(index, 'name', e.target.value)}
                                className="bg-white border-none rounded-xl px-4 py-2 text-sm focus:ring-1 focus:ring-black transition-all"
                              />
                              <input
                                required
                                placeholder="Slug"
                                type="text"
                                value={sub.slug || ''}
                                onChange={(e) => updateSubCategory(index, 'slug', e.target.value)}
                                className="bg-white border-none rounded-xl px-4 py-2 text-xs font-mono focus:ring-1 focus:ring-black transition-all"
                              />
                            </div>
                            <button 
                              type="button"
                              onClick={() => removeSubCategory(index)}
                              className="p-2 text-zinc-300 hover:text-red-500 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                        {formData.subCategories.length === 0 && (
                          <p className="text-center py-4 text-zinc-400 text-xs italic">No sub-categories added yet.</p>
                        )}
                      </div>
                    </div>
                  )}

                  <button type="submit" className="w-full py-4 bg-black text-white rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-zinc-200 transition-all flex items-center justify-center gap-2">
                    <Check size={18} /> {editItem ? 'Update' : 'Create'} {modalType}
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

export default AdminCategories;
