import React, { useEffect, useState } from 'react';
import { PaymentRecord } from '../types';
import { CheckCircle, Clock, Search, X } from 'lucide-react';
import AdminSidebar from '../components/AdminSidebar';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';
import { fetchAdminPayments } from '../services/paymentsApi';

const AdminPayments: React.FC = () => {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPayment, setSelectedPayment] = useState<PaymentRecord | null>(null);

  useEffect(() => {
    const loadPayments = async () => {
      try {
        const nextPayments = await fetchAdminPayments();
        setPayments(nextPayments);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Failed to load payments');
      } finally {
        setLoading(false);
      }
    };

    void loadPayments();
  }, []);

  const totalRevenue = payments
    .filter((payment) => payment.paymentStatus === 'paid')
    .reduce((sum, payment) => sum + payment.amount, 0);
  const pendingPayments = payments.filter((payment) => payment.paymentStatus === 'pending').length;
  const completedPayments = payments.filter((payment) => payment.paymentStatus === 'paid').length;

  const filteredPayments = payments.filter((payment) => {
    const searchValue = searchTerm.toLowerCase();
    const identifier = payment.transactionId || payment.paymentReference;

    return identifier.toLowerCase().includes(searchValue)
      || payment.orderId.toLowerCase().includes(searchValue)
      || (payment.customerEmail || '').toLowerCase().includes(searchValue);
  });

  if (loading) return <div className="h-screen flex items-center justify-center bg-zinc-50"><div className="w-12 h-12 border-4 border-black border-t-transparent rounded-full animate-spin"></div></div>;

  return (
    <div className="flex bg-zinc-50">
      <AdminSidebar />
      <div className="flex-grow p-8 lg:p-12 space-y-12 max-w-7xl mx-auto min-w-0">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Payment Management</h1>
            <p className="text-zinc-400 font-bold uppercase tracking-widest text-xs mt-2">Track transactions and revenue</p>
          </div>
          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-grow md:w-80">
              <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-zinc-400" size={18} />
              <input
                type="text"
                placeholder="Search transactions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full !pl-16 pr-4 py-4 bg-white border border-zinc-100 rounded-2xl text-sm focus:ring-1 focus:ring-black transition-all"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="minimal-card bg-black text-white p-8 space-y-4">
            <div className="flex justify-between items-start">
              <div className="p-3 bg-white/10 rounded-2xl font-bold text-lg">
                TK
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest bg-white/10 px-3 py-1.5 rounded-full">Total Revenue</span>
            </div>
            <h2 className="text-4xl font-bold tracking-tight">TK {totalRevenue.toLocaleString()}</h2>
            <p className="text-white/40 text-xs font-bold uppercase tracking-widest">Lifetime earnings</p>
          </div>

          <div className="minimal-card bg-white p-8 space-y-4">
            <div className="flex justify-between items-start">
              <div className="p-3 bg-zinc-100 text-black rounded-2xl">
                <CheckCircle size={24} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest bg-zinc-100 text-zinc-400 px-3 py-1.5 rounded-full">Completed</span>
            </div>
            <h2 className="text-4xl font-bold tracking-tight">{completedPayments}</h2>
            <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Successful transactions</p>
          </div>

          <div className="minimal-card bg-white p-8 space-y-4">
            <div className="flex justify-between items-start">
              <div className="p-3 bg-zinc-100 text-black rounded-2xl">
                <Clock size={24} />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-widest bg-zinc-100 text-zinc-400 px-3 py-1.5 rounded-full">Pending</span>
            </div>
            <h2 className="text-4xl font-bold tracking-tight">{pendingPayments}</h2>
            <p className="text-zinc-400 text-xs font-bold uppercase tracking-widest">Awaiting confirmation</p>
          </div>
        </div>

        <div className="minimal-card overflow-hidden bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-zinc-50 text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                  <th className="px-8 py-5">Transaction ID</th>
                  <th className="px-8 py-5">Customer</th>
                  <th className="px-8 py-5">Amount</th>
                  <th className="px-8 py-5">Status</th>
                  <th className="px-8 py-5">Date</th>
                  <th className="px-8 py-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-50">
                {filteredPayments.map((payment) => {
                  const displayIdentifier = payment.transactionId || payment.paymentReference;

                  return (
                    <tr key={payment.id} className="hover:bg-zinc-50 transition-all">
                      <td className="px-8 py-6">
                        <span className="text-xs font-mono font-bold text-zinc-400 uppercase">#{displayIdentifier.slice(0, 12)}</span>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-sm font-bold">{payment.customerEmail || 'Unknown'}</p>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-sm font-bold">TK {payment.amount.toLocaleString()}</p>
                      </td>
                      <td className="px-8 py-6">
                        <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1.5 rounded-full flex items-center gap-2 w-fit ${
                          payment.paymentStatus === 'paid' ? 'bg-green-50 text-green-600' : 'bg-orange-50 text-orange-600'
                        }`}>
                          {payment.paymentStatus === 'paid' ? <CheckCircle size={12} /> : <Clock size={12} />}
                          {payment.paymentStatus}
                        </span>
                      </td>
                      <td className="px-8 py-6 text-sm text-zinc-400 font-medium">
                        {new Date(payment.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-8 py-6 text-right">
                        <button
                          onClick={() => setSelectedPayment(payment)}
                          className="px-4 py-2 bg-zinc-100 text-black rounded-xl text-xs font-bold hover:bg-black hover:text-white transition-all"
                        >
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <AnimatePresence>
          {selectedPayment && (
            <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/20 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col border border-zinc-100"
              >
                <div className="p-8 md:p-12 border-b border-zinc-50 flex justify-between items-center shrink-0">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight">Transaction Details</h2>
                    <p className="text-zinc-400 font-bold uppercase tracking-widest text-[10px] mt-1">Order ID: #{selectedPayment.orderId}</p>
                  </div>
                  <button
                    onClick={() => setSelectedPayment(null)}
                    className="p-3 hover:bg-zinc-100 rounded-full transition-all"
                  >
                    <X size={24} className="text-black" />
                  </button>
                </div>

                <div className="flex-grow overflow-y-auto p-8 md:p-12 space-y-12 custom-scrollbar">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                    <div className="space-y-6">
                      <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Customer Information</h3>
                      <div className="space-y-4">
                        <div>
                          <div className="text-sm font-bold text-black">{selectedPayment.shippingAddress?.fullName || 'Unknown'}</div>
                          <div className="text-sm text-zinc-500">{selectedPayment.customerEmail}</div>
                        </div>
                        <div>
                          <div className="text-xs font-bold uppercase tracking-widest text-zinc-400 mb-1">Shipping Address</div>
                          <div className="text-sm text-zinc-600 leading-relaxed">
                            {selectedPayment.shippingAddress?.address}<br />
                            {selectedPayment.shippingAddress?.city}, {selectedPayment.shippingAddress?.postalCode}<br />
                            {selectedPayment.shippingAddress?.country}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-6">
                      <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Payment Details</h3>
                      <div className="space-y-4">
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-zinc-500">Method</span>
                          <span className="text-sm font-bold text-black uppercase">{selectedPayment.paymentMethod}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-sm text-zinc-500">Status</span>
                          <span className={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                            selectedPayment.paymentStatus === 'paid' ? 'bg-green-50 text-green-600' : 'bg-zinc-100 text-zinc-600'
                          }`}>
                            {selectedPayment.paymentStatus}
                          </span>
                        </div>
                        {selectedPayment.transactionId && (
                          <div className="flex justify-between items-center">
                            <span className="text-sm text-zinc-500">Transaction ID</span>
                            <span className="text-sm font-mono text-zinc-400">{selectedPayment.transactionId}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-6">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-zinc-400">Order Items</h3>
                    <div className="space-y-4">
                      {selectedPayment.items?.map((item, idx) => (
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
                      <div className="text-xs font-bold uppercase tracking-widest text-zinc-400">Transaction Date</div>
                      <div className="text-sm font-bold">{selectedPayment.createdAt ? new Date(selectedPayment.createdAt).toLocaleString() : 'N/A'}</div>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="text-xs font-bold uppercase tracking-widest text-zinc-400">Total Amount</div>
                      <div className="text-3xl font-bold text-black">TK {(selectedPayment.amount || 0).toLocaleString()}</div>
                    </div>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};

export default AdminPayments;