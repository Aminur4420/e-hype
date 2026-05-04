import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Mail, Phone, MapPin, Zap, X, Music2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { fetchGeneralSettings, fetchPolicies } from '../services/storefrontApi';

interface ContactSettings {
  email: string;
  location: string;
  phoneNumber: string;
}

interface Policies {
  shippingPolicy: string;
  returnPolicy: string;
  privacyPolicy: string;
  termsOfService: string;
}

const Footer: React.FC = () => {
  const [settings, setSettings] = useState<ContactSettings>({
    email: 'concierge@aurelius.com',
    location: '721 Fifth Avenue, New York, NY',
    phoneNumber: '+1 (212) 555-0123'
  });

  const [policies, setPolicies] = useState<Policies>({
    shippingPolicy: '',
    returnPolicy: '',
    privacyPolicy: '',
    termsOfService: ''
  });

  const [activePolicy, setActivePolicy] = useState<{ title: string; content: string } | null>(null);

  useEffect(() => {
    const loadFooterContent = async () => {
      try {
        const [generalSettings, policySettings] = await Promise.all([
          fetchGeneralSettings(),
          fetchPolicies(),
        ]);

        setSettings({
          email: generalSettings.email,
          location: generalSettings.location,
          phoneNumber: generalSettings.phoneNumber,
        });
        setPolicies(policySettings);
      } catch (error) {
        console.error('Error loading footer content:', error);
      }
    };

    void loadFooterContent();
  }, []);

  const openPolicy = (title: string, content: string) => {
    setActivePolicy({ title, content });
    document.body.style.overflow = 'hidden';
  };

  const closePolicy = () => {
    setActivePolicy(null);
    document.body.style.overflow = 'unset';
  };

  return (
    <footer className="bg-white border-t border-zinc-100 pt-24 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-16 mb-20">
          {/* Brand */}
          <div className="space-y-8">
            <Link to="/" className="flex items-center space-x-2">
              <Zap size={24} className="text-black fill-current" />
              <span className="text-2xl font-sans font-black tracking-tighter text-black uppercase">E-HYPE</span>
            </Link>
            <p className="text-zinc-400 text-sm leading-relaxed font-medium">
              Experience the energy of E-HYPE. Our curated collection brings together the world's most hyped pieces for the modern individual.
            </p>
            <div className="flex space-x-6">
              <a href="#" className="text-zinc-300 hover:text-black transition-all"><Instagram size={20} /></a>
              <a href="https://www.facebook.com/profile.php?id=61576175236700&sk=about" target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:text-black transition-all"><Facebook size={20} /></a>
              <a href="https://www.tiktok.com/en/" target="_blank" rel="noopener noreferrer" className="text-zinc-300 hover:text-black transition-all"><Music2 size={20} /></a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-black font-bold text-xs mb-8 uppercase tracking-widest">Quick Links</h4>
            <ul className="space-y-4 text-sm text-zinc-400 font-bold uppercase tracking-widest">
              <li><Link to="/shop" className="hover:text-black transition-all">New Arrivals</Link></li>
              <li><Link to="/shop" className="hover:text-black transition-all">Best Sellers</Link></li>
              <li><Link to="/about" className="hover:text-black transition-all">About Us</Link></li>
              <li><Link to="/shop" className="hover:text-black transition-all">Watches</Link></li>
            </ul>
          </div>

          {/* Customer Service */}
          <div>
            <h4 className="text-black font-bold text-xs mb-8 uppercase tracking-widest">Customer Care</h4>
            <ul className="space-y-4 text-sm text-zinc-400 font-bold uppercase tracking-widest">
              <li>
                <button 
                  onClick={() => openPolicy('Shipping Policy', policies.shippingPolicy)}
                  className="hover:text-black transition-all text-left"
                >
                  Shipping Policy
                </button>
              </li>
              <li>
                <button 
                  onClick={() => openPolicy('Returns & Exchanges', policies.returnPolicy)}
                  className="hover:text-black transition-all text-left"
                >
                  Returns & Exchanges
                </button>
              </li>
              <li>
                <button 
                  onClick={() => openPolicy('Privacy Policy', policies.privacyPolicy)}
                  className="hover:text-black transition-all text-left"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button 
                  onClick={() => openPolicy('Terms of Service', policies.termsOfService)}
                  className="hover:text-black transition-all text-left"
                >
                  Terms of Service
                </button>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="text-black font-bold text-xs mb-8 tracking-widest">Contact Us</h4>
            <ul className="space-y-6 text-sm text-zinc-400 font-bold  tracking-widest">
              <li className="flex items-start space-x-4">
                <MapPin size={18} className="text-black mt-1 flex-shrink-0" />
                <span className="whitespace-pre-line leading-relaxed">{settings.location}</span>
              </li>
              <li className="flex items-center space-x-4">
                <Phone size={18} className="text-black flex-shrink-0" />
                <span>{settings.phoneNumber}</span>
              </li>
              <li className="flex items-center space-x-4">
                <Mail size={18} className="text-black flex-shrink-0" />
                <span>{settings.email}</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-zinc-50 pt-12 text-center text-zinc-300 text-[10px] font-bold uppercase tracking-widest">
          <p>&copy; {new Date().getFullYear()} E-HYPE. All Rights Reserved.</p>
        </div>
      </div>

      {/* Policy Modal Fragment */}
      <AnimatePresence>
        {activePolicy && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-2xl max-h-[80vh] overflow-hidden flex flex-col border border-zinc-100"
            >
              <div className="p-8 md:p-10 border-b border-zinc-50 flex justify-between items-center shrink-0">
                <h2 className="text-2xl font-bold tracking-tight">{activePolicy.title}</h2>
                <button 
                  onClick={closePolicy}
                  className="p-3 hover:bg-zinc-100 rounded-full transition-all"
                >
                  <X size={24} className="text-black" />
                </button>
              </div>
              <div className="flex-grow overflow-y-auto p-8 md:p-10 custom-scrollbar">
                <div className="prose prose-zinc max-w-none">
                  <div className="text-zinc-600 leading-relaxed whitespace-pre-wrap font-medium">
                    {activePolicy.content || 'Content coming soon...'}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </footer>
  );
};

export default Footer;