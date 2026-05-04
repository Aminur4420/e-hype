import React, { useEffect, useState } from 'react';
import { Order } from '../types';
import { toast } from 'sonner';
import { Search, ChevronDown, ExternalLink, Package, Truck, CheckCircle, Clock, X, Download } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { motion } from 'motion/react';
import { exportToExcel } from '../utils/exportUtils';
import { fetchAdminOrders, updateAdminOrderPaymentStatus, updateAdminOrderStatus } from '../services/ordersApi';
import { fetchInvoiceSettings } from '../services/settingsContentApi';

const AdminOrders: React.FC = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [invoiceSettings, setInvoiceSettings] = useState<any>(null);

  useEffect(() => {
    fetchOrders();
    void loadInvoiceSettings();
  }, []);

  const loadInvoiceSettings = async () => {
    try {
      const settings = await fetchInvoiceSettings();
      setInvoiceSettings(settings);
    } catch (error) {
      console.error('Error fetching invoice settings:', error);
    }
  };

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const fetchedOrders = await fetchAdminOrders();
      setOrders(fetchedOrders);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const updatedOrder = await updateAdminOrderStatus(orderId, newStatus);
      setOrders(prev => prev.map(order => order.id === orderId ? updatedOrder : order));
      setSelectedOrder(prev => prev?.id === orderId ? updatedOrder : prev);
      toast.success('Order status updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update order status');
    }
  };

  const handlePaymentStatusChange = async (orderId: string, newStatus: string) => {
    try {
      const updatedOrder = await updateAdminOrderPaymentStatus(orderId, newStatus);
      setOrders(prev => prev.map(order => order.id === orderId ? updatedOrder : order));
      setSelectedOrder(prev => prev?.id === orderId ? updatedOrder : prev);
      toast.success('Payment status updated');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update payment status');
    }
  };

  const handleDownloadInvoice = (order: Order) => {
    import('../utils/invoiceGenerator').then(module => {
      module.generateInvoice({
        orderId: order.id,
        date: new Date(order.createdAt).toLocaleDateString(),
        customerName: order.shippingAddress?.fullName || 'N/A',
        customerAddress: order.shippingAddress?.address || 'N/A',
        customerCity: order.shippingAddress?.city || 'N/A',
        customerPhone: order.shippingAddress?.phone || '', 
        items: order.items.map(item => ({
          ...item,
          size: item.size || null
        })),
        subtotal: order.subtotal || order.totalAmount,
        discount: order.discount || 0,
        shipping: order.shipping || 0,
        total: order.totalAmount,
        settings: invoiceSettings
      });
    });
  };

  const filteredOrders = orders.filter(o => {
    const matchesSearch = o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.shippingAddress?.fullName?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleExport = () => {
    const exportData = filteredOrders.map(order => ({
      'Order ID': order.id,
      'Customer Name': order.shippingAddress?.fullName || 'N/A',
      'Customer Email': order.customerEmail || 'N/A',
      'Total Amount': order.totalAmount,
      'Status': order.status,
      'Payment Status': order.paymentStatus,
      'Payment Method': order.paymentMethod,
      'Transaction ID': order.transactionId || 'N/A',
      'Items Count': order.items?.length || 0,
      'Shipping Address': `${order.shippingAddress?.address}, ${order.shippingAddress?.city}, ${order.shippingAddress?.country}`,
      'Date': new Date(order.createdAt).toLocaleString()
    }));
    exportToExcel(exportData, `orders_export_${new Date().toISOString().split('T')[0]}`, 'Orders');
    toast.success('Orders data exported to Excel');
  };

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      
      <main className="flex-1 p-8 md:p-12 min-w-0">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-4xl font-bold tracking-tight">Manage Orders</h1>
              <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Track and update customer orders</p>
            </div>
            <div className="flex items-center gap-4 w-full md:w-auto">
              <button
                onClick={handleExport}
                className="flex items-center gap-2 px-6 py-4 bg-white border border-zinc-100 rounded-2xl text-sm font-bold hover:bg-zinc-50 transition-all whitespace-nowrap"
              >
                <Download size={20} />
                Export Excel
              </button>
              <div className="relative w-full md:w-80">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-400" size={20} />
                <input
                  type="text"
                  placeholder="Search orders..."
                  className="minimal-input w-full !pl-16 py-4"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="minimal-card p-6 bg-white">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-zinc-100 rounded-2xl flex items-center justify-center">
                  <Package size={24} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{orders.length}</div>
                  <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Total Orders</div>
                </div>
              </div>
            </div>
            <div className="minimal-card p-6 bg-white">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center">
                  <Truck size={24} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{orders.filter(o => o.status === 'shipped').length}</div>
                  <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Shipped</div>
                </div>
              </div>
            </div>
            <div className="minimal-card p-6 bg-white">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center">
                  <CheckCircle size={24} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{orders.filter(o => o.status === 'delivered').length}</div>
                  <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Delivered</div>
                </div>
              </div>
            </div>
            <div className="minimal-card p-6 bg-white">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center">
                  <Clock size={24} />
                </div>
                <div>
                  <div className="text-2xl font-bold">{orders.filter(o => o.status === 'pending').length}</div>
                  <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">Pending</div>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            {['all', 'pending', 'shipped', 'delivered'].map((status) => (
              <button
                key={status}
                onClick={() => setStatusFilter(status)}
                className={`px-6 py-3 rounded-2xl text-[10px] font-bold uppercase tracking-widest transition-all ${
                  statusFilter === status 
                    ? 'bg-black text-white shadow-xl scale-105' 
                    : 'bg-white text-zinc-400 hover:text-black border border-zinc-100'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="minimal-card overflow-hidden bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                    <th className="px-8 py-5">Order ID</th>
                    <th className="px-8 py-5">Customer</th>
                    <th className="px-8 py-5">Items</th>
                    <th className="px-8 py-5">Payment</th>
                    <th className="px-8 py-5">Total</th>
                    <th className="px-8 py-5">Order Status</th>
                    <th className="px-8 py-5">Payment Status</th>
                    <th className="px-8 py-5">Date</th>
                    <th className="px-8 py-5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-50">
                  {filteredOrders.map((order) => (
                    <motion.tr 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      key={order.id} 
                      className="hover:bg-zinc-50 transition-all cursor-pointer group"
                      onClick={() => setSelectedOrder(order)}
                    >
                      <td className="px-8 py-5 text-sm font-bold text-zinc-300 font-mono group-hover:text-black transition-colors">#{order.id.substring(0, 8)}</td>
                      <td className="px-8 py-5">
                        <div className="text-sm font-bold text-black">{order.shippingAddress?.fullName || 'Unknown Customer'}</div>
                        <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">{order.shippingAddress?.city || 'N/A'}, {order.shippingAddress?.country || 'N/A'}</div>
                      </td>
                      <td className="px-8 py-5 text-sm font-bold text-zinc-400">
                        {order.items?.length || 0} {(order.items?.length || 0) === 1 ? 'item' : 'items'}
                      </td>
                      <td className="px-8 py-5">
                        <div className="text-sm font-bold text-black">{order.paymentMethod || 'N/A'}</div>
                        {order.transactionId && (
                          <div className="text-[10px] text-zinc-400 font-bold uppercase tracking-widest">TXID: {order.transactionId}</div>
                        )}
                      </td>
                      <td className="px-8 py-5 text-sm font-bold text-black">TK {(order.totalAmount || 0).toLocaleString()}</td>
                      <td className="px-8 py-5" onClick={(e) => e.stopPropagation()}>
                        <div className="relative inline-block">
                          <select
                            className={`text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-xl appearance-none cursor-pointer border-none outline-none transition-all ${
                              order.status === 'delivered' ? 'bg-green-50 text-green-600' :
                              order.status === 'shipped' ? 'bg-blue-50 text-blue-600' :
                              'bg-zinc-100 text-zinc-600'
                            }`}
                            value={order.status}
                            onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          >
                            <option value="pending">Pending</option>
                            <option value="processing">Processing</option>
                            <option value="shipped">Shipped</option>
                            <option value="delivered">Delivered</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        </div>
                      </td>
                      <td className="px-8 py-5" onClick={(e) => e.stopPropagation()}>
                        <div className="relative inline-block">
                          <select
                            className={`text-[10px] font-bold uppercase tracking-widest px-4 py-2 rounded-xl appearance-none cursor-pointer border-none outline-none transition-all ${
                              order.paymentStatus === 'paid' ? 'bg-green-50 text-green-600' :
                              order.paymentStatus === 'failed' ? 'bg-red-50 text-red-600' :
                              'bg-zinc-100 text-zinc-600'
                            }`}
                            value={order.paymentStatus}
                            onChange={(e) => handlePaymentStatusChange(order.id, e.target.value)}
                          >
                            <option value="pending">Pending</option>
                            <option value="paid">Paid</option>
                            <option value="failed">Failed</option>
                          </select>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-sm font-bold text-zinc-400">{order.createdAt ? new Date(order.createdAt).toLocaleDateString() : 'N/A'}</td>
                      <td className="px-8 py-5 text-right" onClick={(e) => e.stopPropagation()}>
                        <button 
                          onClick={() => handleDownloadInvoice(order)}
                          className="p-2 bg-zinc-50 hover:bg-zinc-100 rounded-xl transition-all text-zinc-400 hover:text-black"
                          title="Download Invoice"
                        >
                          <Download size={18} />
                        </button>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Order Details Modal */}
        {selectedOrder && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-zinc-100"
            >
              <div className="p-8 md:p-12 border-b border-zinc-50 flex justify-between items-center shrink-0">
                <div>
                  <h2 className="text-3xl font-bold tracking-tight">Order Details</h2>
                  <p className="text-zinc-400 font-bold uppercase tracking-widest text-[10px] mt-1">Order ID: #{selectedOrder.id}</p>
                </div>
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => handleDownloadInvoice(selectedOrder)}
                    className="flex items-center gap-2 px-6 py-3 bg-black text-white rounded-2xl text-xs font-bold uppercase tracking-widest hover:shadow-xl transition-all"
                  >
                    <Download size={16} />
                    <span>Download Invoice</span>
                  </button>
                  <button 
                    onClick={() => setSelectedOrder(null)}
                    className="p-3 hover:bg-zinc-100 rounded-full transition-all"
                  >
                    <X size={24} className="text-black" />
                  </button>
                </div>
              </div>

              <div className="flex-grow overflow-y-auto p-8 md:p-12 space-y-12 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                  <div className="space-y-6">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Customer Information</h3>
                    <div className="space-y-4">
                      <div>
                        <div className="text-sm font-bold text-black">{selectedOrder.shippingAddress?.fullName}</div>
                        <div className="text-sm text-zinc-500">{selectedOrder.customerEmail}</div>
                      </div>
                      <div>
                        <div className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1">Shipping Address</div>
                        <div className="text-sm text-zinc-600 leading-relaxed">
                          {selectedOrder.shippingAddress?.address}<br />
                          {selectedOrder.shippingAddress?.city}, {selectedOrder.shippingAddress?.postalCode}<br />
                          {selectedOrder.shippingAddress?.country}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Payment Details</h3>
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-500">Method</span>
                        <span className="text-sm font-bold text-black uppercase">{selectedOrder.paymentMethod}</span>
                      </div>
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-zinc-500">Status</span>
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                          selectedOrder.paymentStatus === 'paid' ? 'bg-green-50 text-green-600' : 'bg-zinc-100 text-zinc-600'
                        }`}>
                          {selectedOrder.paymentStatus}
                        </span>
                      </div>
                      {selectedOrder.transactionId && (
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-zinc-500">Transaction ID</span>
                          <span className="text-sm font-mono text-zinc-400">{selectedOrder.transactionId}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-6">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Order Items</h3>
                  <div className="space-y-4">
                    {selectedOrder.items?.map((item, idx) => (
                      <div key={idx} className="flex items-center gap-6 p-4 bg-zinc-50 rounded-2xl border border-zinc-100">
                        <div className="w-16 h-16 bg-white rounded-xl overflow-hidden border border-zinc-100 shrink-0">
                          <img src={item.image} alt={item.name} className="w-full h-full object-cover grayscale" referrerPolicy="no-referrer" />
                        </div>
                        <div className="flex-grow">
                          <div className="text-sm font-bold text-black">{item.name}</div>
                          <div className="flex items-center gap-3">
                            <div className="text-xs text-zinc-400 font-bold uppercase tracking-widest">Qty: {item.quantity}</div>
                            {item.size && (
                              <div className="text-xs text-zinc-400 font-bold uppercase tracking-widest border-l border-zinc-200 pl-3">Size: {item.size}</div>
                            )}
                          </div>
                        </div>
                        <div className="text-sm font-bold text-black">TK {(item.price * item.quantity).toLocaleString()}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8 border-t border-zinc-50 flex justify-between items-end">
                  <div className="space-y-1">
                    <div className="text-xs font-bold uppercase tracking-widest text-zinc-400">Order Date</div>
                    <div className="text-sm font-bold">{selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleString() : 'N/A'}</div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="text-xs font-bold uppercase tracking-widest text-zinc-400">Total Amount</div>
                    <div className="text-3xl font-bold text-black">TK {(selectedOrder.totalAmount || 0).toLocaleString()}</div>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminOrders;
