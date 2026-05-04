import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Order } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, PieChart, Pie, Cell 
} from 'recharts';
import { Package, ShoppingBag, Users, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';

import AdminSidebar from '../components/AdminSidebar';
import { fetchAdminDashboardSummary } from '../services/dashboardApi';

const AdminDashboard: React.FC = () => {
  const [stats, setStats] = useState({
    totalRevenue: 0,
    totalOrders: 0,
    totalProducts: 0,
    totalUsers: 0,
    totalSales: 0 // Number of items sold
  });
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [adminLogs, setAdminLogs] = useState<string[]>([]);
  const [salesData, setSalesData] = useState<{ name: string; sales: number }[]>([]);
  const [revenueData, setRevenueData] = useState<{ name: string; revenue: number }[]>([]);
  const [categoryData, setCategoryData] = useState<{ name: string; value: number }[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const summary = await fetchAdminDashboardSummary();
        setStats(summary.stats);
        setRecentOrders(summary.recentOrders || []);
        setAdminLogs(summary.adminLogs || []);
        setSalesData((summary.salesData || []).map((item) => ({
          name: item.name,
          sales: item.sales || 0,
        })));
        setRevenueData((summary.revenueData || []).map((item) => ({
          name: item.name,
          revenue: item.revenue || 0,
        })));
        setCategoryData((summary.categoryData || []).map((item) => ({
          name: item.name,
          value: item.value || 0,
        })));
      } catch (error) {
        console.error('Failed to load admin dashboard summary:', error);
        toast.error(error instanceof Error ? error.message : 'Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };

    void loadDashboard();
  }, []);

  const COLORS = ['#000000', '#71717a', '#a1a1aa', '#d4d4d8'];

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Dashboard Overview</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Real-time store performance</p>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="minimal-card p-8 space-y-6 bg-white">
            <div className="flex justify-between items-start">
              <div className="p-4 bg-zinc-50 rounded-2xl text-black font-bold text-xl flex items-center justify-center w-12 h-12">TK</div>
              <span className="text-xs font-bold text-green-600 flex items-center bg-green-50 px-2 py-1 rounded-lg">+12% <ArrowUpRight size={12} className="ml-1" /></span>
            </div>
            <div>
              <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Total Revenue</p>
              <h3 className="text-3xl font-bold tracking-tight mt-1">TK {stats.totalRevenue.toLocaleString()}</h3>
            </div>
          </div>
          <div className="minimal-card p-8 space-y-6 bg-white">
            <div className="flex justify-between items-start">
              <div className="p-4 bg-zinc-50 rounded-2xl text-black"><ShoppingBag size={24} /></div>
              <span className="text-xs font-bold text-green-600 flex items-center bg-green-50 px-2 py-1 rounded-lg">+5% <ArrowUpRight size={12} className="ml-1" /></span>
            </div>
            <div>
              <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Total Orders</p>
              <h3 className="text-3xl font-bold tracking-tight mt-1">{stats.totalOrders}</h3>
            </div>
          </div>
          <div className="minimal-card p-8 space-y-6 bg-white">
            <div className="flex justify-between items-start">
              <div className="p-4 bg-zinc-50 rounded-2xl text-black"><Package size={24} /></div>
            </div>
            <div>
              <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Total Sales</p>
              <h3 className="text-3xl font-bold tracking-tight mt-1">{stats.totalSales}</h3>
            </div>
          </div>
          <div className="minimal-card p-8 space-y-6 bg-white">
            <div className="flex justify-between items-start">
              <div className="p-4 bg-zinc-50 rounded-2xl text-black"><Users size={24} /></div>
            </div>
            <div>
              <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Total Users</p>
              <h3 className="text-3xl font-bold tracking-tight mt-1">{stats.totalUsers}</h3>
            </div>
          </div>
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="minimal-card p-8 bg-white lg:col-span-2">
            <h3 className="text-lg font-bold mb-10 uppercase tracking-widest">Sales Performance (Line Chart)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={salesData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                  <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #f4f4f5', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    itemStyle={{ color: '#000000', fontWeight: 'bold' }}
                  />
                  <Line type="monotone" dataKey="sales" stroke="#000000" strokeWidth={3} dot={{ r: 4, fill: '#000000' }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="minimal-card p-8 bg-white">
            <h3 className="text-lg font-bold mb-10 uppercase tracking-widest">Categories (Pie Chart)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    innerRadius={80}
                    outerRadius={110}
                    paddingAngle={8}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #f4f4f5', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="minimal-card p-8 bg-white lg:col-span-3">
            <h3 className="text-lg font-bold mb-10 uppercase tracking-widest">Revenue (Bar Chart)</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" vertical={false} />
                  <XAxis dataKey="name" stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#ffffff', border: '1px solid #f4f4f5', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)' }}
                    itemStyle={{ color: '#000000', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="revenue" fill="#000000" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Recent Orders Table */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 minimal-card overflow-hidden bg-white">
            <div className="p-8 border-b border-zinc-50 flex justify-between items-center">
              <h3 className="text-lg font-bold uppercase tracking-widest">Recent Orders</h3>
              <Link to="/admin/orders" className="text-xs font-bold text-black hover:underline transition-all uppercase tracking-widest">View All</Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                    <th className="px-8 py-5">Order ID</th>
                    <th className="px-8 py-5">Customer</th>
                    <th className="px-8 py-5">Payment</th>
                    <th className="px-8 py-5">Amount</th>
                    <th className="px-8 py-5">Status</th>
                    <th className="px-8 py-5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-zinc-50 transition-all">
                      <td className="px-8 py-5 text-sm font-mono text-zinc-400">#{order.id.substring(0, 8)}</td>
                      <td className="px-8 py-5 text-sm font-bold">{order.shippingAddress.fullName}</td>
                      <td className="px-8 py-5 text-sm font-bold text-zinc-400">{order.paymentMethod}</td>
                      <td className="px-8 py-5 text-sm font-bold">TK {order.totalAmount.toLocaleString()}</td>
                      <td className="px-8 py-5">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full ${
                          order.status === 'delivered' ? 'bg-green-50 text-green-600' :
                          order.status === 'shipped' ? 'bg-blue-50 text-blue-600' :
                          'bg-zinc-100 text-zinc-600'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="px-8 py-5 text-sm text-zinc-400 font-medium">{new Date(order.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Backend Logs */}
          <div className="minimal-card bg-white p-8">
            <h3 className="text-lg font-bold mb-8 uppercase tracking-widest">System Logs (Backend)</h3>
            <div className="space-y-4">
              {adminLogs.map((log, i) => (
                <div key={i} className="p-4 bg-zinc-50 rounded-xl border border-zinc-100">
                  <p className="text-xs font-mono text-zinc-600">{log}</p>
                </div>
              ))}
              {adminLogs.length === 0 && (
                <p className="text-xs text-zinc-400 italic">No logs available from backend.</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
