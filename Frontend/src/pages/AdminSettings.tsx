import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { Mail, MapPin, Phone, Save, Loader2, ArrowLeft, MessageSquare, FileText, Image as ImageIcon, Settings2, Globe, Hash, Upload } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AdminSidebar from '../components/AdminSidebar';
import { fetchGeneralSettings } from '../services/storefrontApi';
import { updateAdminGeneralSettings } from '../services/settingsContentApi';

interface ContactSettings {
  email: string;
  location: string;
  phoneNumber: string;
  whatsappNumber: string;
  bkashNumber: string;
  nagadNumber: string;
  chatAutoMessage: string;
}

interface InvoiceSettings {
  invoiceName: string;
  logoUrl: string;
  storeName: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  prefix: string;
  footerText: string;
  terms: string;
  paymentText: string;
  contactText: string;
  customerPrefix: string;
  currencySymbol: string;
  labelBillTo: string;
  labelTerms: string;
}

const AdminSettings: React.FC = () => {
  const [settings, setSettings] = useState<ContactSettings>({
    email: '',
    location: '',
    phoneNumber: '',
    whatsappNumber: '',
    bkashNumber: '',
    nagadNumber: '',
    chatAutoMessage: ''
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await fetchGeneralSettings();
        setSettings({
          email: data.supportEmail || data.email || '',
          location: data.locationText || data.location || '',
          phoneNumber: data.phoneNumber || '',
          whatsappNumber: data.whatsappNumber || '',
          bkashNumber: data.bkashNumber || '',
          nagadNumber: data.nagadNumber || '',
          chatAutoMessage: data.chatAutoMessage || 'Hello! How can we help you today?'
        });
      } catch (error) {
        console.error('Error fetching settings:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load settings');
      } finally {
        setLoading(false);
      }
    };
    void fetchSettings();
  }, []);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateAdminGeneralSettings(settings);
      setSettings({
        email: updated.supportEmail || updated.email || '',
        location: updated.locationText || updated.location || '',
        phoneNumber: updated.phoneNumber || '',
        whatsappNumber: updated.whatsappNumber || '',
        bkashNumber: updated.bkashNumber || '',
        nagadNumber: updated.nagadNumber || '',
        chatAutoMessage: updated.chatAutoMessage || ''
      });
      toast.success('Contact settings updated successfully');
    } catch (error) {
      console.error('Error updating settings:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update contact settings');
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
              <h1 className="text-4xl font-bold tracking-tight">Store Settings</h1>
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Manage your store configuration and contact info</p>
            </div>

            <form
              onSubmit={handleContactSubmit}
              className="minimal-card p-12 space-y-12 bg-white"
            >
              <div className="grid grid-cols-1 gap-10">
                {/* Email */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <Mail size={16} className="text-black" />
                    <span>Support Email</span>
                  </label>
                  <input
                    type="email"
                    required
                    className="minimal-input w-full"
                    placeholder="hello@example.com"
                    value={settings.email}
                    onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                  />
                </div>

                {/* Phone & WhatsApp */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <Phone size={16} className="text-black" />
                      <span>Contact Number</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="minimal-input w-full"
                      placeholder="+1 (555) 000-0000"
                      value={settings.phoneNumber}
                      onChange={(e) => setSettings({ ...settings, phoneNumber: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <svg className="w-4 h-4 text-emerald-600 fill-current" viewBox="0 0 24 24">
                        <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.067 2.877 1.215 3.076.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
                      </svg>
                      <span>WhatsApp Number</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="88017XXXXXXXX"
                      value={settings.whatsappNumber}
                      onChange={(e) => setSettings({ ...settings, whatsappNumber: e.target.value })}
                    />
                  </div>
                </div>

                {/* bKash & Nagad */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <div className="w-4 h-4 bg-pink-500 rounded-full" />
                      <span>bKash Merchant Number</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="017XXXXXXXX"
                      value={settings.bkashNumber}
                      onChange={(e) => setSettings({ ...settings, bkashNumber: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <div className="w-4 h-4 bg-orange-500 rounded-full" />
                      <span>Nagad Merchant Number</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="017XXXXXXXX"
                      value={settings.nagadNumber}
                      onChange={(e) => setSettings({ ...settings, nagadNumber: e.target.value })}
                    />
                  </div>
                </div>

                {/* Location */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <MapPin size={16} className="text-black" />
                    <span>Store Location</span>
                  </label>
                  <textarea
                    required
                    className="minimal-input w-full h-40 resize-none"
                    placeholder="12 Bond Street, London W1S 3SR"
                    value={settings.location}
                    onChange={(e) => setSettings({ ...settings, location: e.target.value })}
                  ></textarea>
                </div>

                {/* Chat Auto Message */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <MessageSquare size={16} className="text-black" />
                    <span>Chat Auto Message</span>
                  </label>
                  <textarea
                    required
                    className="minimal-input w-full h-32 resize-none"
                    placeholder="Initial greeting message for customers..."
                    value={settings.chatAutoMessage}
                    onChange={(e) => setSettings({ ...settings, chatAutoMessage: e.target.value })}
                  ></textarea>
                  <div className="flex flex-col gap-2">
                    <p className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">This message will be shown when the chat is first opened.</p>
                    <p className="text-[10px] text-emerald-600 font-bold uppercase tracking-widest">Tip: Use {"{name}"} to personalize the message with the user's name.</p>
                  </div>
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
                  <span className="text-lg">{saving ? 'Saving Changes...' : 'Save Settings'}</span>
                </button>
              </div>
            </form>

            <div className="bg-zinc-50 rounded-3xl p-10 border border-zinc-100">
              <h3 className="text-lg font-bold mb-8 uppercase tracking-widest text-black">Preview</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-sm">
                <div className="space-y-2">
                  <p className="text-zinc-400 font-bold uppercase text-[10px] tracking-widest">Email</p>
                  <p className="font-bold text-lg">{settings.email || 'Not set'}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-zinc-400 font-bold uppercase text-[10px] tracking-widest">Phone</p>
                  <p className="font-bold text-lg">{settings.phoneNumber || 'Not set'}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-zinc-400 font-bold uppercase text-[10px] tracking-widest">Location</p>
                  <p className="font-bold text-lg whitespace-pre-line">{settings.location || 'Not set'}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default AdminSettings;
