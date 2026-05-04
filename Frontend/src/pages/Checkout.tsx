import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { CreditCard, Truck, ShieldCheck, CheckCircle2, ArrowLeft, Smartphone, MapPin, Plus, Minus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { District, ProductSize } from '../types';
import { CheckoutSummaryData, fetchCheckoutSummary, fetchShippingDistricts } from '../services/checkoutApi';
import { placeOrder } from '../services/ordersApi';
import { confirmPayment, createPayment } from '../services/paymentsApi';
import { fetchGeneralSettings } from '../services/storefrontApi';
import { fetchInvoiceSettings } from '../services/settingsContentApi';

const Checkout: React.FC = () => {
  const { cart, totals, clearCart, updateQuantity, updateSize, removeFromCart, couponCode } = useCart();
  const { user, profile } = useAuth();
  const navigate = useNavigate();
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'creditCard' | 'bkash' | 'nagad' | 'Cash On Delivery'>('creditCard');
  const [merchantSettings, setMerchantSettings] = useState({ bkashNumber: '', nagadNumber: '' });
  const [districts, setDistricts] = useState<District[]>([]);
  const [selectedDistrict, setSelectedDistrict] = useState<District | null>(null);
  const [summary, setSummary] = useState<CheckoutSummaryData>({
    items: [],
    subtotal: totals.subtotal,
    discount: totals.totalDiscount,
    shipping: 0,
    total: Math.max(0, totals.subtotal - totals.totalDiscount),
    district: null,
  });
  const [loadingSummary, setLoadingSummary] = useState(false);

  const [formData, setFormData] = useState({
    fullName: profile?.shippingAddress?.fullName || profile?.displayName || '',
    email: user?.email || '',
    phone: profile?.phone || '',
    address: profile?.shippingAddress?.address || '',
    city: profile?.shippingAddress?.city || '',
    postalCode: profile?.shippingAddress?.postalCode || '',
    country: profile?.shippingAddress?.country || 'Bangladesh',
    cardNumber: '',
    expiry: '',
    cvv: '',
    transactionId: ''
  });

  useEffect(() => {
    const loadDistricts = async () => {
      try {
        const districtList = await fetchShippingDistricts();
        setDistricts(districtList);
      } catch (error) {
        console.error('Error fetching districts:', error);
      }
    };
    void loadDistricts();
  }, []);

  useEffect(() => {
    if (profile) {
      setFormData(prev => ({
        ...prev,
        fullName: prev.fullName || profile.shippingAddress?.fullName || profile.displayName || '',
        address: prev.address || profile.shippingAddress?.address || '',
        city: prev.city || profile.shippingAddress?.city || '',
        postalCode: prev.postalCode || profile.shippingAddress?.postalCode || '',
        country: prev.country || profile.shippingAddress?.country || 'Bangladesh',
      }));
    }
  }, [profile]);

  useEffect(() => {
    const fetchMerchantSettings = async () => {
      try {
        const settings = await fetchGeneralSettings();
        setMerchantSettings({
          bkashNumber: settings.bkashNumber || '',
          nagadNumber: settings.nagadNumber || ''
        });
      } catch (error) {
        console.error('Error fetching merchant settings:', error);
      }
    };
    void fetchMerchantSettings();
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleDistrictChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const district = districts.find(d => d.id === e.target.value);
    setSelectedDistrict(district || null);
    if (district) {
      setFormData(prev => ({ ...prev, city: district.name }));
    }
  };

  useEffect(() => {
    let active = true;

    const loadSummary = async () => {
      if (cart.length === 0) {
        if (active) {
          setSummary({
            items: [],
            subtotal: 0,
            discount: 0,
            shipping: 0,
            total: 0,
            district: null,
          });
        }
        return;
      }

      setLoadingSummary(true);
      try {
        const nextSummary = await fetchCheckoutSummary({
          items: cart.map((item) => ({
            id: item.id,
            quantity: item.quantity,
            selectedSize: item.selectedSize || '',
          })),
          districtId: selectedDistrict?.id,
          couponCode,
        });

        if (active) {
          setSummary(nextSummary);
        }
      } catch (error) {
        console.error('Error fetching checkout summary:', error);
        if (active) {
          toast.error(error instanceof Error ? error.message : 'Failed to update checkout summary');
        }
      } finally {
        if (active) {
          setLoadingSummary(false);
        }
      }
    };

    void loadSummary();

    return () => {
      active = false;
    };
  }, [cart, selectedDistrict?.id, couponCode]);

  const currentShipping = summary.shipping;
  const finalTotal = summary.total;

  const [orderId, setOrderId] = useState<string | null>(null);
  const [lastOrderData, setLastOrderData] = useState<any>(null);
  const [invoiceSettings, setInvoiceSettings] = useState<any>(null);

  useEffect(() => {
    const loadInvoiceSettings = async () => {
      try {
        const settings = await fetchInvoiceSettings();
        setInvoiceSettings(settings);
      } catch (error) {
        console.error('Error fetching invoice settings:', error);
      }
    };
    void loadInvoiceSettings();
  }, []);

  const resolveApiPaymentMethod = () => (
    paymentMethod === 'creditCard'
      ? 'Credit Card'
      : paymentMethod === 'bkash'
        ? 'bKash'
        : paymentMethod === 'nagad'
          ? 'Nagad'
          : 'Cash On Delivery'
  );

  const buildPaymentSnapshot = (stage: 'create' | 'confirm') => {
    const sanitizedCardNumber = formData.cardNumber.replace(/\s+/g, '');

    return {
      flow: 'checkout',
      stage,
      source: 'cart',
      method: resolveApiPaymentMethod(),
      districtId: selectedDistrict?.id || null,
      transactionId: formData.transactionId || null,
      cardLast4: paymentMethod === 'creditCard' && sanitizedCardNumber ? sanitizedCardNumber.slice(-4) : null,
      cardExpiry: paymentMethod === 'creditCard' && formData.expiry ? formData.expiry : null,
    };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || loadingSummary) return;

    if (paymentMethod === 'Cash On Delivery' && !selectedDistrict) {
      toast.error('Please select your district for delivery');
      return;
    }

    if ((paymentMethod === 'bkash' || paymentMethod === 'nagad') && !formData.transactionId) {
      toast.error('Please provide the transaction ID');
      return;
    }

    setIsProcessing(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));

      const apiPaymentMethod = resolveApiPaymentMethod();
      const transactionId = (paymentMethod === 'bkash' || paymentMethod === 'nagad') ? formData.transactionId : undefined;

      const order = await placeOrder({
        source: 'cart',
        email: formData.email,
        districtId: selectedDistrict?.id,
        paymentMethod: apiPaymentMethod,
        transactionId,
        shippingAddress: {
          fullName: formData.fullName,
          phone: formData.phone,
          address: formData.address,
          city: formData.city,
          postalCode: formData.postalCode,
          country: formData.country
        }
      });

      let finalizedOrder = order;
      let paymentSyncError: string | null = null;

      try {
        const paymentResult = await createPayment({
          orderId: order.id,
          paymentMethod: apiPaymentMethod,
          transactionId,
          gatewayResponse: buildPaymentSnapshot('create'),
        });

        if (paymentMethod !== 'Cash On Delivery') {
          const confirmationResult = await confirmPayment({
            paymentReference: paymentResult.payment.paymentReference,
            transactionId,
            status: 'paid',
            gatewayStatus: 'confirmed',
            gatewayResponse: buildPaymentSnapshot('confirm'),
          });
          finalizedOrder = confirmationResult.order;
        } else {
          finalizedOrder = paymentResult.order;
        }
      } catch (paymentError) {
        console.error('Payment sync error:', paymentError);
        paymentSyncError = paymentMethod === 'Cash On Delivery'
          ? 'Order placed, but payment tracking is still pending'
          : 'Order placed, but payment confirmation is still pending';
      }

      setOrderId(finalizedOrder.id);
      setLastOrderData(finalizedOrder);
      setIsSuccess(true);
      await clearCart(true);

      if (paymentSyncError) {
        toast.error(paymentSyncError);
      } else {
        toast.success('Order placed successfully');
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to place order');
    } finally {
      setIsProcessing(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-32 text-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="space-y-8"
        >
          <div className="w-32 h-32 bg-zinc-100 rounded-full flex items-center justify-center mx-auto">
            <CheckCircle2 size={64} className="text-black" />
          </div>
          <h1 className="text-4xl font-bold tracking-tight">Order Confirmed</h1>
          <p className="text-zinc-500 max-w-md mx-auto">Thank you for your purchase. Your order has been received and is being prepared with the utmost care.</p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8">
            <button 
              onClick={() => {
                if (orderId && lastOrderData) {
                  import('../utils/invoiceGenerator').then(module => {
                    module.generateInvoice({
                      orderId: orderId,
                      date: new Date(lastOrderData.createdAt).toLocaleDateString(),
                      customerName: lastOrderData.shippingAddress.fullName,
                      customerAddress: lastOrderData.shippingAddress.address,
                      customerCity: lastOrderData.shippingAddress.city,
                      customerPhone: lastOrderData.shippingAddress.phone || '',
                      items: lastOrderData.items.map((item: any) => ({
                        ...item,
                        size: item.size || null
                      })),
                      subtotal: lastOrderData.subtotal,
                      discount: lastOrderData.discount,
                      shipping: lastOrderData.shipping,
                      total: lastOrderData.totalAmount,
                      settings: invoiceSettings
                    });
                  });
                }
              }}
              className="minimal-button px-12 bg-zinc-100 text-black hover:bg-zinc-200"
            >
              Download Invoice
            </button>
            <button onClick={() => navigate('/')} className="minimal-button px-12">Return to Home</button>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
      <div className="flex items-center space-x-4 mb-12">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
          <ArrowLeft size={24} />
        </button>
        <h1 className="text-4xl font-bold tracking-tight">Checkout</h1>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-16">
        {/* Shipping & Payment */}
        <div className="lg:col-span-2 space-y-16">
          {/* Shipping */}
          <section className="space-y-10">
            <div className="flex items-center space-x-4 border-b border-zinc-100 pb-6">
              <div className="p-3 bg-zinc-100 rounded-2xl">
                <Truck size={24} className="text-black" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Shipping Information</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Full Name</label>
                <input type="text" name="fullName" required className="minimal-input w-full" value={formData.fullName} onChange={handleInputChange} />
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Email Address</label>
                <input type="email" name="email" required className="minimal-input w-full" value={formData.email} onChange={handleInputChange} />
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Phone Number</label>
                <input type="tel" name="phone" required className="minimal-input w-full" value={formData.phone} onChange={handleInputChange} placeholder="017XXXXXXXX" />
              </div>
              <div className="md:col-span-2 space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Shipping Address</label>
                <input type="text" name="address" required className="minimal-input w-full" value={formData.address} onChange={handleInputChange} />
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">District (Bangladesh)</label>
                <div className="relative">
                  <MapPin className="absolute left-5 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" size={18} />
                  <select
                    name="district"
                    required
                    onChange={handleDistrictChange}
                    className="minimal-input w-full !pl-16 appearance-none"
                    value={selectedDistrict?.id || ''}
                  >
                    <option value="">Select District</option>
                    {districts.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">City / Area</label>
                <input type="text" name="city" required className="minimal-input w-full" value={formData.city} onChange={handleInputChange} />
              </div>
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Postal Code</label>
                <input type="text" name="postalCode" required className="minimal-input w-full" value={formData.postalCode} onChange={handleInputChange} />
              </div>
              <div className="md:col-span-2 space-y-3">
                <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Country</label>
                <input type="text" name="country" required className="minimal-input w-full" value={formData.country} onChange={handleInputChange} />
              </div>
            </div>
          </section>

          {/* Payment */}
          <section className="space-y-10">
            <div className="flex items-center space-x-4 border-b border-zinc-100 pb-6">
              <div className="p-3 bg-zinc-100 rounded-2xl">
                <CreditCard size={24} className="text-black" />
              </div>
              <h2 className="text-2xl font-bold tracking-tight">Payment Method</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
              <button
                type="button"
                onClick={() => setPaymentMethod('creditCard')}
                className={`p-4 md:p-6 rounded-2xl md:rounded-3xl border-2 transition-all flex flex-col items-center space-y-2 md:space-y-3 ${
                  paymentMethod === 'creditCard' ? 'border-black bg-zinc-50' : 'border-zinc-100 hover:border-zinc-200'
                }`}
              >
                <CreditCard size={20} className="md:w-6 md:h-6" />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest">Card</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('bkash')}
                className={`p-4 md:p-6 rounded-2xl md:rounded-3xl border-2 transition-all flex flex-col items-center space-y-2 md:space-y-3 ${
                  paymentMethod === 'bkash' ? 'border-pink-500 bg-pink-50' : 'border-zinc-100 hover:border-zinc-200'
                }`}
              >
                <Smartphone size={20} className="text-pink-500 md:w-6 md:h-6" />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest">bKash</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('nagad')}
                className={`p-4 md:p-6 rounded-2xl md:rounded-3xl border-2 transition-all flex flex-col items-center space-y-2 md:space-y-3 ${
                  paymentMethod === 'nagad' ? 'border-orange-500 bg-orange-50' : 'border-zinc-100 hover:border-zinc-200'
                }`}
              >
                <Smartphone size={20} className="text-orange-500 md:w-6 md:h-6" />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest">Nagad</span>
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('Cash On Delivery')}
                className={`p-4 md:p-6 rounded-2xl md:rounded-3xl border-2 transition-all flex flex-col items-center space-y-2 md:space-y-3 ${
                  paymentMethod === 'Cash On Delivery' ? 'border-black bg-zinc-50' : 'border-zinc-100 hover:border-zinc-200'
                }`}
              >
                <Truck size={20} className="md:w-6 md:h-6" />
                <span className="text-[10px] md:text-xs font-bold uppercase tracking-widest text-center">COD</span>
              </button>
            </div>

            {paymentMethod === 'creditCard' ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 animate-in fade-in duration-300">
                <div className="md:col-span-2 space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Card Number</label>
                  <input type="text" name="cardNumber" required={paymentMethod === 'creditCard'} placeholder="0000 0000 0000 0000" className="minimal-input w-full" value={formData.cardNumber} onChange={handleInputChange} />
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Expiry Date</label>
                  <input type="text" name="expiry" required={paymentMethod === 'creditCard'} placeholder="MM/YY" className="minimal-input w-full" value={formData.expiry} onChange={handleInputChange} />
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">CVV</label>
                  <input type="text" name="cvv" required={paymentMethod === 'creditCard'} placeholder="000" className="minimal-input w-full" value={formData.cvv} onChange={handleInputChange} />
                </div>
              </div>
            ) : paymentMethod === 'Cash On Delivery' ? (
              <div className="p-8 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-6 animate-in fade-in duration-300">
                <div className="space-y-2">
                  <p className="text-sm font-medium text-zinc-600">
                    You will pay <span className="text-black font-bold">TK {finalTotal.toLocaleString()}</span> in cash when your order is delivered to your doorstep.
                  </p>
                  <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest">
                    Please keep the exact amount ready for the delivery person.
                  </p>
                </div>
                
                {!selectedDistrict && (
                  <div className="p-4 bg-orange-50 border border-orange-100 rounded-2xl flex items-start gap-3">
                    <Truck className="text-orange-500 shrink-0" size={18} />
                    <p className="text-xs text-orange-700 font-medium leading-relaxed">
                      Please select your district in the shipping section above to see the final delivery charge and total.
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-8 animate-in fade-in duration-300">
                <div className="p-8 bg-zinc-50 rounded-3xl border border-zinc-100 space-y-4">
                  <p className="text-sm font-medium text-zinc-600">
                    Please send <span className="text-black font-bold">TK {finalTotal.toLocaleString()}</span> to the following {paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} merchant number:
                  </p>
                  <p className="text-3xl font-bold tracking-tighter text-black">
                    {paymentMethod === 'bkash' ? merchantSettings.bkashNumber || 'Not set' : merchantSettings.nagadNumber || 'Not set'}
                  </p>
                  <p className="text-xs text-zinc-400 font-bold uppercase tracking-widest">
                    Use "Payment" option in your {paymentMethod === 'bkash' ? 'bKash' : 'Nagad'} app.
                  </p>
                </div>
                <div className="space-y-3">
                  <label className="text-xs font-bold uppercase tracking-widest text-zinc-400">Transaction ID</label>
                  <input 
                    type="text" 
                    name="transactionId" 
                    required 
                    placeholder="Enter your transaction ID" 
                    className="minimal-input w-full" 
                    value={formData.transactionId} 
                    onChange={handleInputChange} 
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="minimal-card p-10 bg-white sticky top-32">
            <h2 className="text-2xl font-bold mb-8 tracking-tight">Order Summary</h2>
            
            <div className="space-y-6 mb-8 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
              {cart.map(item => (
                <div key={`${item.id}-${item.selectedSize}`} className="space-y-4 pb-6 border-b border-zinc-50 last:border-0">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center space-x-4">
                      <div className="w-20 h-20 bg-zinc-50 rounded-2xl flex items-center justify-center overflow-hidden shrink-0">
                        <img src={item.images[0]} alt={item.name} className="w-full h-full object-contain p-2" referrerPolicy="no-referrer" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-sm font-bold line-clamp-1">{item.name}</p>
                        <p className="text-sm font-bold text-black">TK {item.price.toLocaleString()}</p>
                      </div>
                    </div>
                    <button 
                      type="button"
                      onClick={() => removeFromCart(item.id, item.selectedSize)}
                      className="p-2 text-zinc-300 hover:text-red-500 transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    {/* Size Selector */}
                    {item.sizes && item.sizes.length > 0 && (
                      <div className="flex-1">
                        <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1 block">Select Size</label>
                        <select
                          value={item.selectedSize || ''}
                          onChange={(e) => updateSize(item.id, item.selectedSize, e.target.value)}
                          className="w-full bg-zinc-50 border border-zinc-100 rounded-xl px-3 py-2 text-xs font-bold uppercase tracking-widest focus:outline-none focus:border-black transition-colors"
                        >
                          {item.sizes.map((s: ProductSize) => (
                            <option key={s.size} value={s.size} disabled={s.stock === 0}>
                              {s.size} {s.stock === 0 ? '(Out of Stock)' : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Quantity Selector */}
                    <div className="flex-1">
                      <label className="text-[10px] font-bold uppercase tracking-widest text-zinc-400 mb-1 block">Quantity</label>
                      <div className="flex items-center justify-between bg-zinc-50 rounded-xl border border-zinc-100 p-1">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1, item.selectedSize)}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-colors text-zinc-400 hover:text-black"
                        >
                          <Minus size={14} />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1, item.selectedSize)}
                          className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white transition-colors text-zinc-400 hover:text-black"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-4 mb-10 pt-8 border-t border-zinc-100">
              <div className="flex justify-between text-zinc-500 font-medium">
                <span>Subtotal</span>
                <span className="text-black font-bold">TK {summary.subtotal.toLocaleString()}</span>
              </div>
              {summary.discount > 0 && (
                <div className="flex justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span className="font-bold">-TK {summary.discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-500 font-medium">
                <span>Shipping</span>
                <span className="text-black font-bold uppercase text-[10px] tracking-widest">
                  {currentShipping === 0 ? 'Free' : `TK ${currentShipping.toLocaleString()}`}
                </span>
              </div>
              <div className="flex justify-between text-2xl font-bold pt-6 border-t border-zinc-100">
                <span>Total</span>
                <span>TK {finalTotal.toLocaleString()}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isProcessing || loadingSummary}
              className="minimal-button w-full flex items-center justify-center space-x-3 py-6 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isProcessing ? (
                <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <ShieldCheck size={20} />
                  <span className="text-lg">Complete Order</span>
                </>
              )}
            </button>
            
            <p className="mt-8 text-[10px] text-zinc-400 font-bold uppercase tracking-widest text-center">
              Your data is encrypted and secure.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Checkout;
