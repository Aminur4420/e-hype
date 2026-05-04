import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Shield, Save, Loader2, FileText, Truck, RefreshCw, Lock } from 'lucide-react';
import { motion } from 'motion/react';
import AdminSidebar from '../components/AdminSidebar';
import { fetchPolicies } from '../services/storefrontApi';
import { updateAdminPolicies } from '../services/settingsContentApi';

interface Policies {
  shippingPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsOfService: string;
}

const AdminPolicies: React.FC = () => {
  const [policies, setPolicies] = useState<Policies>({
    shippingPolicy: '',
    returnPolicy: '',
    privacyPolicy: '',
    termsOfService: ''
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadPolicies = async () => {
      try {
        const policyData = await fetchPolicies();
        setPolicies(policyData);
      } catch (error) {
        console.error('Error fetching policies:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load policies');
      } finally {
        setLoading(false);
      }
    };
    void loadPolicies();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateAdminPolicies(policies);
      toast.success('Policies updated successfully');
    } catch (error) {
      console.error('Error updating policies:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update policies');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      
      <main className="flex-1 p-8 md:p-12 min-w-0">
        <div className="max-w-4xl mx-auto space-y-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-12"
          >
            <div className="space-y-2">
              <h1 className="text-4xl font-bold tracking-tight">Store Policies</h1>
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Manage legal and shipping information for your customers</p>
            </div>

            <form
              onSubmit={handleSubmit}
              className="minimal-card p-12 space-y-12 bg-white"
            >
              <div className="grid grid-cols-1 gap-12">
                {/* Shipping Policy */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <Truck size={16} className="text-black" />
                    <span>Shipping Policy</span>
                  </label>
                  <textarea
                    className="minimal-input w-full h-64 resize-none"
                    placeholder="Describe your shipping methods, times, and costs..."
                    value={policies.shippingPolicy}
                    onChange={(e) => setPolicies({ ...policies, shippingPolicy: e.target.value })}
                  ></textarea>
                </div>

                {/* Return Policy */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <RefreshCw size={16} className="text-black" />
                    <span>Returns & Exchanges</span>
                  </label>
                  <textarea
                    className="minimal-input w-full h-64 resize-none"
                    placeholder="Describe your return and exchange process..."
                    value={policies.returnPolicy}
                    onChange={(e) => setPolicies({ ...policies, returnPolicy: e.target.value })}
                  ></textarea>
                </div>

                {/* Privacy Policy */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <Shield size={16} className="text-black" />
                    <span>Privacy Policy</span>
                  </label>
                  <textarea
                    className="minimal-input w-full h-64 resize-none"
                    placeholder="Describe how you handle customer data..."
                    value={policies.privacyPolicy}
                    onChange={(e) => setPolicies({ ...policies, privacyPolicy: e.target.value })}
                  ></textarea>
                </div>

                {/* Terms of Service */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <Lock size={16} className="text-black" />
                    <span>Terms of Service</span>
                  </label>
                  <textarea
                    className="minimal-input w-full h-64 resize-none"
                    placeholder="Describe the legal terms of using your website..."
                    value={policies.termsOfService}
                    onChange={(e) => setPolicies({ ...policies, termsOfService: e.target.value })}
                  ></textarea>
                </div>
              </div>

              <div className="pt-8">
                <button
                  type="submit"
                  disabled={saving}
                  className="minimal-button w-full flex items-center justify-center space-x-3 py-5 disabled:opacity-50"
                >
                  {saving ? (
                    <Loader2 size={24} className="animate-spin" />
                  ) : (
                    <Save size={24} />
                  )}
                  <span className="text-lg">{saving ? 'Saving Policies...' : 'Save Policies'}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default AdminPolicies;
