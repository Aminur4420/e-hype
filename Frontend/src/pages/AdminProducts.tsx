import React, { useEffect, useState } from 'react';
import { Product, Category, Brand } from '../types';
import { Plus, Edit2, Trash2, X, Upload, Search, Image as ImageIcon, Loader2 } from 'lucide-react';
import { toast } from 'sonner';

import AdminSidebar from '../components/AdminSidebar';
import { fetchCategories, fetchBrands } from '../services/storefrontApi';
import { createAdminProduct, deleteAdminProduct, fetchAdminProducts, updateAdminProduct, uploadAdminProductImage } from '../services/adminProductsApi';

const createEmptyFormData = (categories: Category[]) => ({
  name: '',
  description: '',
  price: 0,
  originalPrice: 0,
  category: categories[0]?.name || '',
  subcategory: '',
  brand: '',
  stock: 0,
  sizes: [] as { size: string; stock: number }[],
  images: [''],
  featured: false,
  bestSeller: false,
});

const resolveErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error && error.message.trim() !== '') {
    return error.message;
  }

  return fallback;
};

const AdminProducts: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);
  const [formData, setFormData] = useState(createEmptyFormData([]));

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [fetchedProducts, fetchedCategories, fetchedBrands] = await Promise.all([
        fetchAdminProducts(),
        fetchCategories(),
        fetchBrands()
      ]);

      setProducts(fetchedProducts);
      setCategories(fetchedCategories);
      setBrands(fetchedBrands);

      if (fetchedCategories.length > 0 && !formData.category) {
        setFormData(prev => ({ ...prev, category: fetchedCategories[0].name }));
      }
    } catch (error) {
      toast.error(resolveErrorMessage(error, 'Failed to load products'));
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    let val: any = value;
    if (type === 'number') {
      val = value === '' ? 0 : parseFloat(value);
    }
    setFormData({
      ...formData,
      [name]: val
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    // Validate file size (e.g., 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image size should be less than 5MB');
      return;
    }

    setUploadingIndex(index);
    try {
      const downloadURL = await uploadAdminProductImage(file);
      
      const newImages = [...formData.images];
      newImages[index] = downloadURL;
      setFormData({ ...formData, images: newImages });
      toast.success('Image uploaded successfully');
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Failed to upload image');
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Clean up data
      const cleanedData = { ...formData };
      if (!cleanedData.originalPrice || cleanedData.originalPrice <= cleanedData.price) {
        delete (cleanedData as any).originalPrice;
      }

      const productData = {
        ...cleanedData,
        rating: editingProduct?.rating || 5,
        numReviews: editingProduct?.numReviews || 0,
        createdAt: editingProduct?.createdAt || new Date().toISOString()
      };

      if (editingProduct) {
        await updateAdminProduct(editingProduct.id, productData);
        toast.success('Product updated');
      } else {
        await createAdminProduct(productData);
        toast.success('Product added');
      }
      setIsModalOpen(false);
      setEditingProduct(null);
      setFormData(createEmptyFormData(categories));
      await fetchData();
    } catch (error) {
      toast.error(resolveErrorMessage(error, editingProduct ? 'Failed to update product' : 'Failed to create product'));
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteAdminProduct(id);
      toast.success('Product deleted');
      setDeleteConfirmId(null);
      await fetchData();
    } catch (error) {
      toast.error(resolveErrorMessage(error, 'Failed to delete product'));
    }
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setFormData({
      name: product.name || '',
      description: product.description || '',
      price: product.price || 0,
      originalPrice: product.originalPrice || 0,
      category: product.category || categories[0]?.name || '',
      subcategory: product.subcategory || '',
      brand: product.brand || '',
      stock: product.stock || 0,
      sizes: product.sizes || [],
      images: product.images && product.images.length > 0 ? product.images : [''],
      featured: product.featured || false,
      bestSeller: product.bestSeller || false
    });
    setIsModalOpen(true);
  };

  const filteredProducts = products.filter(p => 
    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Product Management</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Manage your inventory</p>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-grow md:w-80">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                placeholder="Search products..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full !pl-16 pr-4 py-4 bg-white border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
              />
            </div>
            <button
              onClick={() => { setEditingProduct(null); setFormData(createEmptyFormData(categories)); setIsModalOpen(true); }}
              className="px-6 py-4 bg-black text-white rounded-2xl text-sm font-bold flex items-center gap-2 hover:shadow-xl hover:shadow-zinc-200 transition-all whitespace-nowrap"
            >
              <Plus size={18} /> Add Product
            </button>
          </div>
        </div>

        <div className="minimal-card overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                  <th className="px-8 py-5">Product</th>
                  <th className="px-8 py-5">Category</th>
                  <th className="px-8 py-5">Price</th>
                  <th className="px-8 py-5">Stock</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {filteredProducts.map((product) => (
                  <tr key={product.id} className="hover:bg-zinc-50 transition-all">
                    <td className="px-8 py-6">
                      <div className="flex items-center space-x-4">
                        <div className="w-12 h-12 bg-zinc-50 rounded-xl overflow-hidden border border-zinc-100">
                          <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                        </div>
                        <span className="text-sm font-bold text-black">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-8 py-6 text-sm font-bold text-zinc-400">{product.category}</td>
                    <td className="px-8 py-6 text-sm font-bold text-black">TK {product.price.toLocaleString()}</td>
                    <td className="px-8 py-6">
                      <span className={`text-xs font-bold px-3 py-1.5 rounded-full ${
                        product.stock > 10 ? 'bg-green-50 text-green-600' : 
                        product.stock > 0 ? 'bg-orange-50 text-orange-600' : 
                        'bg-red-50 text-red-600'
                      }`}>
                        {product.stock} in stock
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex justify-end items-center space-x-2">
                        <button onClick={() => openEditModal(product)} className="p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black">
                          <Edit2 size={18} />
                        </button>
                        <button onClick={() => setDeleteConfirmId(product.id)} className="p-2 hover:bg-red-50 rounded-xl transition-all text-zinc-400 hover:text-red-500">
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        {deleteConfirmId && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
            <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-sm p-8 text-center space-y-6 border border-zinc-100">
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto">
                <Trash2 size={32} />
              </div>
              <div>
                <h3 className="text-xl font-bold">Delete Product?</h3>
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
            </div>
          </div>
        )}

        {/* Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-12 space-y-10 relative border border-zinc-100">
              <button onClick={() => setIsModalOpen(false)} className="absolute top-8 right-8 text-zinc-300 hover:text-black transition-all">
                <X size={28} />
              </button>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">{editingProduct ? 'Edit Product' : 'Add New Product'}</h2>
                <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs">Fill in the details below</p>
              </div>
              
              <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="md:col-span-2 space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Product Name</label>
                  <input type="text" name="name" required className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" value={formData.name || ''} onChange={handleInputChange} />
                </div>
                <div className="md:col-span-2 space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Description</label>
                  <textarea name="description" required className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all h-32 resize-none" value={formData.description || ''} onChange={handleInputChange}></textarea>
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Price (TK)</label>
                  <input type="number" name="price" required className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" value={formData.price ?? 0} onChange={handleInputChange} />
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Original Price (TK) (Optional)</label>
                  <input type="number" name="originalPrice" className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" value={formData.originalPrice ?? 0} onChange={handleInputChange} />
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Stock</label>
                  <input type="number" name="stock" required className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" value={formData.stock ?? 0} onChange={handleInputChange} />
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Category</label>
                  <select 
                    name="category" 
                    className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" 
                    value={formData.category || ''} 
                    onChange={(e) => setFormData({ ...formData, category: e.target.value, subcategory: '' })}
                  >
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.name}>{cat.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Sub-category</label>
                  <select 
                    name="subcategory" 
                    className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" 
                    value={formData.subcategory || ''} 
                    onChange={handleInputChange}
                    disabled={!formData.category || !categories.find(c => c.name === formData.category)?.subCategories?.length}
                  >
                    <option value="">None</option>
                    {categories.find(c => c.name === formData.category)?.subCategories?.map((sub, idx) => (
                      <option key={idx} value={sub.name}>{sub.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Brand</label>
                  <select 
                    name="brand" 
                    className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" 
                    value={formData.brand || ''} 
                    onChange={handleInputChange}
                  >
                    <option value="">None</option>
                    {brands.map(brand => (
                      <option key={brand.id} value={brand.name}>{brand.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-3 flex items-center pt-8">
                  <input 
                    type="checkbox" 
                    id="featured" 
                    name="featured" 
                    className="w-5 h-5 accent-black rounded-lg" 
                    checked={formData.featured}
                    onChange={(e) => setFormData({...formData, featured: e.target.checked})}
                  />
                  <label htmlFor="featured" className="ml-3 text-xs font-bold uppercase tracking-widest text-zinc-400">Featured Product</label>
                </div>
                <div className="space-y-3 flex items-center pt-8">
                  <input 
                    type="checkbox" 
                    id="bestSeller" 
                    name="bestSeller" 
                    className="w-5 h-5 accent-black rounded-lg" 
                    checked={formData.bestSeller}
                    onChange={(e) => setFormData({...formData, bestSeller: e.target.checked})}
                  />
                  <label htmlFor="bestSeller" className="ml-3 text-xs font-bold uppercase tracking-widest text-zinc-400">Best Seller</label>
                </div>
                <div className="md:col-span-2 space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Available Sizes & Stock</label>
                    <button 
                      type="button" 
                      onClick={() => setFormData({...formData, sizes: [...formData.sizes, { size: '', stock: 0 }]})}
                      className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-black transition-all flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Size
                    </button>
                  </div>
                  <div className="space-y-3">
                    {formData.sizes.map((sizeObj, index) => (
                      <div key={index} className="flex gap-2 items-center">
                        <input 
                          type="text" 
                          className="flex-grow px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" 
                          value={sizeObj.size} 
                          onChange={(e) => {
                            const newSizes = [...formData.sizes];
                            newSizes[index].size = e.target.value;
                            setFormData({...formData, sizes: newSizes});
                          }} 
                          placeholder="Size (e.g. XL, 42)"
                        />
                        <input 
                          type="number" 
                          className="w-24 px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all" 
                          value={sizeObj.stock} 
                          onChange={(e) => {
                            const newSizes = [...formData.sizes];
                            newSizes[index].stock = parseInt(e.target.value) || 0;
                            setFormData({...formData, sizes: newSizes});
                          }} 
                          placeholder="Stock"
                        />
                        <button 
                          type="button" 
                          onClick={() => {
                            const newSizes = formData.sizes.filter((_, i) => i !== index);
                            setFormData({...formData, sizes: newSizes});
                          }}
                          className="p-4 bg-red-50 text-red-500 rounded-2xl hover:bg-red-100 transition-all"
                        >
                          <X size={18} />
                        </button>
                      </div>
                    ))}
                    {formData.sizes.length === 0 && (
                      <p className="text-xs text-zinc-400 italic">No specific sizes added. Using general stock.</p>
                    )}
                  </div>
                </div>

                <div className="md:col-span-2 space-y-4">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Product Images (URLs)</label>
                    <button 
                      type="button" 
                      onClick={() => setFormData({...formData, images: [...formData.images, '']})}
                      className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 hover:text-black transition-all flex items-center gap-1"
                    >
                      <Plus size={12} /> Add Image
                    </button>
                  </div>
                  <div className="space-y-3">
                    {formData.images.map((url, index) => (
                      <div key={index} className="space-y-2">
                        <div className="flex gap-2">
                          <div className="relative flex-grow">
                            <input 
                              type="text" 
                              className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all pr-12" 
                              value={url || ''} 
                              onChange={(e) => {
                                const newImages = [...formData.images];
                                newImages[index] = e.target.value;
                                setFormData({ ...formData, images: newImages });
                              }} 
                              placeholder="Image URL or upload below"
                            />
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-300">
                              <ImageIcon size={18} />
                            </div>
                          </div>
                          {formData.images.length > 1 && (
                            <button 
                              type="button" 
                              onClick={() => {
                                const newImages = formData.images.filter((_, i) => i !== index);
                                setFormData({ ...formData, images: newImages });
                              }}
                              className="p-4 bg-red-50 text-red-500 rounded-2xl hover:bg-red-100 transition-all"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                        
                        <div className="flex items-center gap-4">
                          <label className="flex-grow">
                            <div className={`flex items-center justify-center gap-2 px-5 py-3 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                              uploadingIndex === index 
                                ? 'bg-zinc-50 border-zinc-200 cursor-not-allowed' 
                                : 'bg-white border-zinc-100 hover:border-black hover:bg-zinc-50'
                            }`}>
                              {uploadingIndex === index ? (
                                <>
                                  <Loader2 size={16} className="animate-spin text-zinc-400" />
                                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Upload size={16} className="text-zinc-400" />
                                  <span className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Choose File</span>
                                </>
                              )}
                            </div>
                            <input 
                              type="file" 
                              className="hidden" 
                              accept="image/*"
                              disabled={uploadingIndex !== null}
                              onChange={(e) => handleImageUpload(e, index)}
                            />
                          </label>
                          {url && (
                            <div className="w-12 h-12 rounded-xl overflow-hidden border border-zinc-100 flex-shrink-0">
                              <img src={url} alt="Preview" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="md:col-span-2 pt-8">
                  <button type="submit" className="w-full py-5 bg-black text-white rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-zinc-200 transition-all">
                    {editingProduct ? 'Update Product' : 'Create Product'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminProducts;
