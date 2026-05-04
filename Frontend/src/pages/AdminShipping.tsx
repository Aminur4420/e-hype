import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { District } from '../types';
import { Truck, Plus, Trash2, Edit2, Search, X, Check, MapPin } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

const AdminShipping: React.FC = () => {
  const [districts, setDistricts] = useState<District[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<District | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    deliveryCharge: 0
  });

  useEffect(() => {
    const fetchDistricts = async () => {
      try {
        const q = query(collection(db, 'districts'), orderBy('name'));
        const snap = await getDocs(q);
        setDistricts(snap.docs.map(d => ({ ...d.data(), id: d.id } as District)));
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'districts');
      } finally {
        setLoading(false);
      }
    };
    fetchDistricts();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editItem) {
        await updateDoc(doc(db, 'districts', editItem.id), formData);
        setDistricts(prev => prev.map(d => d.id === editItem.id ? { ...d, ...formData } : d));
        toast.success('District updated successfully');
      } else {
        const docRef = await addDoc(collection(db, 'districts'), formData);
        setDistricts(prev => [...prev, { ...formData, id: docRef.id }].sort((a, b) => a.name.localeCompare(b.name)));
        toast.success('District added successfully');
      }
      setIsModalOpen(false);
      setEditItem(null);
      setFormData({ name: '', deliveryCharge: 0 });
    } catch (error) {
      handleFirestoreError(error, editItem ? OperationType.UPDATE : OperationType.CREATE, 'districts');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this district?')) return;
    try {
      await deleteDoc(doc(db, 'districts', id));
      setDistricts(prev => prev.filter(d => d.id !== id));
      toast.success('District deleted');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `districts/${id}`);
    }
  };

  const filteredDistricts = districts.filter(d => 
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Shipping & Districts</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Manage delivery charges for Bangladesh districts</p>
          </div>
          <button 
            onClick={() => { setEditItem(null); setFormData({ name: '', deliveryCharge: 0 }); setIsModalOpen(true); }}
            className="px-6 py-3 bg-black text-white rounded-2xl text-sm font-bold flex items-center gap-2 hover:shadow-xl hover:shadow-zinc-200 transition-all"
          >
            <Plus size={18} /> Add District
          </button>
        </div>

        <div className="flex items-center gap-10 w-full md:w-80">
          <div className="relative w-full">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
            <input
              type="text"
              placeholder="Search districts..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-4 bg-white border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDistricts.map((district) => (
            <motion.div 
              layout
              key={district.id} 
              className="minimal-card bg-white p-6 space-y-6 hover:shadow-xl hover:shadow-zinc-100 transition-all group"
            >
              <div className="flex justify-between items-start">
                <div className="p-3 bg-zinc-100 rounded-2xl text-black">
                  <MapPin size={20} />
                </div>
                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-all">
                  <button 
                    onClick={() => { setEditItem(district); setFormData({ name: district.name, deliveryCharge: district.deliveryCharge }); setIsModalOpen(true); }}
                    className="p-2 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black"
                  >
                    <Edit2 size={16} />
                  </button>
                  <button 
                    onClick={() => handleDelete(district.id)}
                    className="p-2 hover:bg-red-50 rounded-xl transition-all text-zinc-400 hover:text-red-500"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>

              <div>
                <h3 className="text-lg font-bold">{district.name}</h3>
                <div className="flex items-center gap-2 mt-2 text-zinc-500">
                  <Truck size={14} />
                  <span className="text-xs font-bold uppercase tracking-widest">Delivery Charge</span>
                </div>
                <p className="text-2xl font-bold mt-1">TK {district.deliveryCharge.toLocaleString()}</p>
              </div>
            </motion.div>
          ))}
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
                className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-8 space-y-8"
              >
                <div className="flex justify-between items-center">
                  <h3 className="text-2xl font-bold">{editItem ? 'Edit' : 'Add'} District</h3>
                  <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-zinc-100 rounded-full transition-all">
                    <X size={20} />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">District Name</label>
                    <input
                      required
                      type="text"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                      placeholder="e.g. Dhaka, Chittagong"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 ml-1">Delivery Charge (TK)</label>
                    <input
                      required
                      type="number"
                      value={formData.deliveryCharge}
                      onChange={(e) => setFormData({ ...formData, deliveryCharge: Number(e.target.value) })}
                      className="w-full px-5 py-4 bg-zinc-50 border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
                    />
                  </div>
                  <button type="submit" className="w-full py-5 bg-black text-white rounded-2xl font-bold text-sm hover:shadow-xl hover:shadow-zinc-200 transition-all flex items-center justify-center gap-2">
                    <Check size={18} /> {editItem ? 'Update' : 'Add'} District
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

export default AdminShipping;
