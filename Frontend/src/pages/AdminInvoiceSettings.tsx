import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { FileText, Save, Loader2, Image as ImageIcon, Globe, Hash, Upload, MapPin, Mail, Settings2, MessageSquare, Phone } from 'lucide-react';
import { motion } from 'motion/react';
import AdminSidebar from '../components/AdminSidebar';
import { fetchInvoiceSettings, updateAdminInvoiceSettings } from '../services/settingsContentApi';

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
  pageSize: 'a4' | 'a5';
}

const AdminInvoiceSettings: React.FC = () => {
  const [invoiceSettings, setInvoiceSettings] = useState<InvoiceSettings>({
    invoiceName: 'TAX INVOICE',
    logoUrl: '',
    storeName: '',
    address: '',
    phone: '',
    email: '',
    website: '',
    prefix: 'INV-',
    footerText: 'Thank you for your business!',
    terms: 'Please pay within 15 days.',
    paymentText: 'Make all payments to',
    contactText: 'If you have any questions about this invoice, please contact',
    customerPrefix: 'CUST-',
    currencySymbol: 'TK',
    labelBillTo: 'BILL TO',
    labelTerms: 'TERMS & CONDITIONS',
    pageSize: 'a4'
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const data = await fetchInvoiceSettings();
        setInvoiceSettings(prev => ({ ...prev, ...data }));
      } catch (error) {
        console.error('Error fetching invoice settings:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load invoice settings');
      } finally {
        setLoading(false);
      }
    };
    void fetchSettings();
  }, []);

  const handleInvoiceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await updateAdminInvoiceSettings(invoiceSettings);
      setInvoiceSettings(updated);
      toast.success('Invoice settings updated successfully');
    } catch (error) {
      console.error('Error updating invoice settings:', error);
      toast.error(error instanceof Error ? error.message : 'Failed to update invoice settings');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please upload an image file');
      return;
    }

    if (file.size > 500 * 1024) {
      toast.error('Logo size should be less than 500KB for optimal performance');
      return;
    }

    setUploading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        setInvoiceSettings(prev => ({ ...prev, logoUrl: base64String }));
        setUploading(false);
        toast.success('Logo processed successfully');
      };
      reader.onerror = () => {
        toast.error('Failed to read image file');
        setUploading(false);
      };
      reader.readAsDataURL(file);
    } catch (error: any) {
      console.error('Error processing logo:', error);
      toast.error('Failed to process logo');
      setUploading(false);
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
              <h1 className="text-4xl font-bold tracking-tight">Invoice Settings</h1>
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Customize your store invoices and branding</p>
            </div>

            <form
              onSubmit={handleInvoiceSubmit}
              className="minimal-card p-12 space-y-12 bg-white"
            >
              <div className="grid grid-cols-1 gap-10">
                {/* Invoice Name & Prefix */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <FileText size={16} className="text-black" />
                      <span>Invoice Name</span>
                    </label>
                    <input
                      type="text"
                      required
                      className="minimal-input w-full"
                      placeholder="TAX INVOICE"
                      value={invoiceSettings.invoiceName}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, invoiceName: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <Hash size={16} className="text-black" />
                      <span>Invoice Prefix</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="INV-"
                      value={invoiceSettings.prefix}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, prefix: e.target.value })}
                    />
                  </div>
                </div>

                {/* Logo Upload */}
                <div className="space-y-4">
                  <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                    <ImageIcon size={16} className="text-black" />
                    <span>Invoice Logo</span>
                  </label>
                  <div className="flex flex-col md:flex-row gap-8 items-start">
                    <div className="flex-1 w-full">
                      <div className="relative group">
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="hidden"
                          id="logo-upload"
                          disabled={uploading}
                        />
                        <label
                          htmlFor="logo-upload"
                          className={`flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-zinc-200 rounded-3xl cursor-pointer hover:border-black hover:bg-zinc-50 transition-all ${uploading ? 'opacity-50 cursor-not-allowed' : ''}`}
                        >
                          {uploading ? (
                            <Loader2 size={32} className="animate-spin text-zinc-400" />
                          ) : (
                            <>
                              <Upload size={32} className="text-zinc-400 group-hover:text-black transition-colors mb-4" />
                              <span className="text-xs font-bold uppercase tracking-widest text-zinc-400 group-hover:text-black transition-colors">
                                Click to upload logo
                              </span>
                              <span className="text-[10px] text-zinc-400 mt-2">PNG, JPG or SVG (Max 500KB)</span>
                            </>
                          )}
                        </label>
                      </div>
                      
                      <div className="mt-6">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-2 block">Or use Image URL</label>
                        <input
                          type="url"
                          className="minimal-input w-full"
                          placeholder="https://example.com/logo.png"
                          value={invoiceSettings.logoUrl}
                          onChange={(e) => setInvoiceSettings({ ...invoiceSettings, logoUrl: e.target.value })}
                        />
                      </div>
                    </div>
                    
                    {invoiceSettings.logoUrl && (
                      <div className="space-y-4">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 block">Preview</label>
                        <div className="w-40 h-40 border border-zinc-100 rounded-3xl overflow-hidden bg-zinc-50 flex items-center justify-center p-4 shadow-sm">
                          <img 
                            src={invoiceSettings.logoUrl} 
                            alt="Logo Preview" 
                            className="max-w-full max-h-full object-contain"
                            onError={(e) => (e.currentTarget.style.display = 'none')}
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => setInvoiceSettings(prev => ({ ...prev, logoUrl: '' }))}
                          className="text-[10px] font-bold uppercase tracking-widest text-red-500 hover:text-red-600 transition-colors"
                        >
                          Remove Logo
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Store Info */}
                <div className="space-y-8">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-black border-b border-zinc-100 pb-4">Store Information on Invoice</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="space-y-4">
                      <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                        <Globe size={16} className="text-black" />
                        <span>Store Name</span>
                      </label>
                      <input
                        type="text"
                        required
                        className="minimal-input w-full"
                        placeholder="E-HYPE BOUTIQUE"
                        value={invoiceSettings.storeName}
                        onChange={(e) => setInvoiceSettings({ ...invoiceSettings, storeName: e.target.value })}
                      />
                    </div>
                    <div className="space-y-4">
                      <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                        <Mail size={16} className="text-black" />
                        <span>Contact Email</span>
                      </label>
                      <input
                        type="email"
                        className="minimal-input w-full"
                        placeholder="billing@example.com"
                        value={invoiceSettings.email}
                        onChange={(e) => setInvoiceSettings({ ...invoiceSettings, email: e.target.value })}
                      />
                    </div>
                    <div className="space-y-4">
                      <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                        <Globe size={16} className="text-black" />
                        <span>Website</span>
                      </label>
                      <input
                        type="text"
                        className="minimal-input w-full"
                        placeholder="www.example.com"
                        value={invoiceSettings.website}
                        onChange={(e) => setInvoiceSettings({ ...invoiceSettings, website: e.target.value })}
                      />
                    </div>
                    <div className="space-y-4">
                      <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                        <Phone size={16} className="text-black" />
                        <span>Contact Phone</span>
                      </label>
                      <input
                        type="text"
                        className="minimal-input w-full"
                        placeholder="017XXXXXXXX"
                        value={invoiceSettings.phone}
                        onChange={(e) => setInvoiceSettings({ ...invoiceSettings, phone: e.target.value })}
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <MapPin size={16} className="text-black" />
                      <span>Store Address</span>
                    </label>
                    <textarea
                      className="minimal-input w-full h-24 resize-none"
                      placeholder="Full address for invoice header..."
                      value={invoiceSettings.address}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, address: e.target.value })}
                    ></textarea>
                  </div>
                </div>

                {/* Footer & Terms */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <Settings2 size={16} className="text-black" />
                      <span>Footer Text</span>
                    </label>
                    <textarea
                      className="minimal-input w-full h-32 resize-none"
                      placeholder="Thank you for shopping with us!"
                      value={invoiceSettings.footerText}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, footerText: e.target.value })}
                    ></textarea>
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <FileText size={16} className="text-black" />
                      <span>Terms & Conditions</span>
                    </label>
                    <textarea
                      className="minimal-input w-full h-32 resize-none"
                      placeholder="Return policy, payment terms, etc."
                      value={invoiceSettings.terms}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, terms: e.target.value })}
                    ></textarea>
                  </div>
                </div>

                {/* Additional Labels */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <Settings2 size={16} className="text-black" />
                      <span>Payment Label</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="Make all payments to"
                      value={invoiceSettings.paymentText}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, paymentText: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <MessageSquare size={16} className="text-black" />
                      <span>Contact Label</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="If you have any questions about this invoice, please contact"
                      value={invoiceSettings.contactText}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, contactText: e.target.value })}
                    />
                  </div>
                </div>

                {/* More Labels */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <Hash size={16} className="text-black" />
                      <span>Customer ID Prefix</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="CUST-"
                      value={invoiceSettings.customerPrefix}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, customerPrefix: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <Globe size={16} className="text-black" />
                      <span>Currency Symbol</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="TK"
                      value={invoiceSettings.currencySymbol}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, currencySymbol: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <FileText size={16} className="text-black" />
                      <span>Bill To Label</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="BILL TO"
                      value={invoiceSettings.labelBillTo}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, labelBillTo: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <FileText size={16} className="text-black" />
                      <span>Terms Label</span>
                    </label>
                    <input
                      type="text"
                      className="minimal-input w-full"
                      placeholder="TERMS & CONDITIONS"
                      value={invoiceSettings.labelTerms}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, labelTerms: e.target.value })}
                    />
                  </div>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3 text-xs font-bold uppercase tracking-widest text-zinc-400">
                      <FileText size={16} className="text-black" />
                      <span>Page Size</span>
                    </label>
                    <select
                      className="minimal-input w-full"
                      value={invoiceSettings.pageSize}
                      onChange={(e) => setInvoiceSettings({ ...invoiceSettings, pageSize: e.target.value as 'a4' | 'a5' })}
                    >
                      <option value="a4">A4 (Standard)</option>
                      <option value="a5">A5 (Small)</option>
                    </select>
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
                  <span className="text-lg">{saving ? 'Saving Invoice Settings...' : 'Save Invoice Settings'}</span>
                </button>
              </div>
            </form>

            <div className="bg-zinc-50 rounded-3xl p-10 border border-zinc-100">
              <h3 className="text-lg font-bold mb-8 uppercase tracking-widest text-black">Preview</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-sm">
                <div className="space-y-2">
                  <p className="text-zinc-400 font-bold uppercase text-[10px] tracking-widest">Invoice Name</p>
                  <p className="font-bold text-lg">{invoiceSettings.invoiceName || 'Not set'}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-zinc-400 font-bold uppercase text-[10px] tracking-widest">Store Name</p>
                  <p className="font-bold text-lg">{invoiceSettings.storeName || 'Not set'}</p>
                </div>
                <div className="space-y-2">
                  <p className="text-zinc-400 font-bold uppercase text-[10px] tracking-widest">Prefix</p>
                  <p className="font-bold text-lg">{invoiceSettings.prefix || 'Not set'}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default AdminInvoiceSettings;
