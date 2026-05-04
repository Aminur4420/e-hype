import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, Package, ShoppingBag, Users, Layers, 
  Tag, CreditCard, Image, Settings, FileText, MessageSquare, Truck, Shield 
} from 'lucide-react';

const AdminSidebar: React.FC = () => {
  const location = useLocation();

  const menuItems = [
    { name: 'Dashboard', path: '/admin', icon: LayoutDashboard },
    { name: 'Products', path: '/admin/products', icon: Package },
    { name: 'Orders', path: '/admin/orders', icon: ShoppingBag },
    { name: 'Users', path: '/admin/users', icon: Users },
    { name: 'Categories', path: '/admin/categories', icon: Layers },
    { name: 'Discounts', path: '/admin/discounts', icon: Tag },
    { name: 'Payments', path: '/admin/payments', icon: CreditCard },
    { name: 'Shipping', path: '/admin/shipping', icon: Truck },
    { name: 'Invoice Settings', path: '/admin/invoice', icon: FileText },
    { name: 'Policies', path: '/admin/policies', icon: Shield },
    { name: 'Content', path: '/admin/content', icon: Image },
    { name: 'Settings', path: '/admin/settings', icon: Settings },
    { name: 'Activity Logs', path: '/admin/logs', icon: FileText },
    { name: 'Chat Logs', path: '/admin/chats', icon: MessageSquare },
  ];

  return (
    <div className="w-64 bg-white border-r border-zinc-100 h-[calc(100vh-5rem)] sticky top-20 overflow-y-auto hidden lg:block flex-shrink-0">
      <div className="p-8">
        <h2 className="text-xs font-bold text-zinc-400 uppercase tracking-[0.2em] mb-8">Admin Panel</h2>
        <nav className="space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center space-x-4 px-6 py-4 rounded-2xl text-sm font-bold transition-all ${
                  isActive 
                    ? 'bg-black text-white shadow-xl shadow-zinc-200' 
                    : 'text-zinc-500 hover:bg-zinc-50 hover:text-black'
                }`}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
};

export default AdminSidebar;
