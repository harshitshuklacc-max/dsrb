/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { User, MapPin, Heart, ShoppingBag, Truck, Lock, Plus, Trash2, Key, CheckCircle, Clock } from 'lucide-react';
import { Customer, Order, Product } from '../types';

interface CustomerDashboardProps {
  customer: Customer | null;
  onLogin: (customer: Customer, token: string) => void;
  onLogout: () => void;
  products: Product[];
  onAddToCart: (prod: Product, quantity: number, variants?: Record<string, string>) => void;
}

export default function CustomerDashboard({ customer, onLogin, onLogout, products, onAddToCart }: CustomerDashboardProps) {
  // Login / Register state
  const [isRegister, setIsRegister] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Address form
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName] = useState('Chhattisgarh');
  const [pincode, setPincode] = useState('');

  // Orders and Tracking State
  const [orders, setOrders] = useState<Order[]>([]);
  const [trackingId, setTrackingId] = useState('');
  const [trackedOrder, setTrackedOrder] = useState<Order | null>(null);
  const [trackingSearchError, setTrackingSearchError] = useState('');

  // Fetch active customer orders when logged in
  const fetchOrders = async (token: string) => {
    try {
      const res = await fetch('/api/customer/orders', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders || []);
      }
    } catch (e) {
      console.error('Error fetching orders:', e);
    }
  };

  // Trigger login
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      const endpoint = isRegister ? '/api/auth/customer/register' : '/api/auth/customer/login';
      const bodyPayload = isRegister ? { email, password, name, phone } : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed');
        return;
      }

      const activeCust = isRegister ? {
        id: data.id,
        email: data.email,
        name: data.name,
        phone: data.phone,
        verified: true,
        addresses: [],
        wishlist: [],
        cart: [],
        createdAt: new Date().toISOString()
      } : data.customer;

      onLogin(activeCust, data.token);
      localStorage.setItem('dsrb_customer_token', data.token);
      localStorage.setItem('dsrb_customer_profile', JSON.stringify(activeCust));
      fetchOrders(data.token);
    } catch (err: any) {
      setErrorMsg('Server connection failed: ' + err.message);
    }
  };

  // Add address
  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customer) return;

    const newAddress = {
      id: 'ADDR-' + Math.floor(Math.random() * 1000000),
      street,
      city,
      state: stateName,
      pincode,
      isDefault: customer.addresses.length === 0
    };

    const updatedAddresses = [...customer.addresses, newAddress];
    const token = localStorage.getItem('dsrb_customer_token');

    try {
      const res = await fetch('/api/customer/profile/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ addresses: updatedAddresses })
      });

      if (res.ok) {
        const data = await res.json();
        onLogin(data.customer, token || '');
        localStorage.setItem('dsrb_customer_profile', JSON.stringify(data.customer));
        setStreet('');
        setCity('');
        setPincode('');
        setShowAddressForm(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Address
  const handleDeleteAddress = async (addrId: string) => {
    if (!customer) return;
    const updatedAddresses = customer.addresses.filter(a => a.id !== addrId);
    const token = localStorage.getItem('dsrb_customer_token');

    try {
      const res = await fetch('/api/customer/profile/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ addresses: updatedAddresses })
      });

      if (res.ok) {
        const data = await res.json();
        onLogin(data.customer, token || '');
        localStorage.setItem('dsrb_customer_profile', JSON.stringify(data.customer));
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Track Order via input
  const handleTrackSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackingSearchError('');
    setTrackedOrder(null);

    const checkId = trackingId.trim();
    if (!checkId) return;

    try {
      const res = await fetch(`/api/orders/track/${checkId}`);
      if (res.ok) {
        const data = await res.json();
        setTrackedOrder(data.order);
      } else {
        setTrackingSearchError('Tracking identifier not found. Double check your order receipt.');
      }
    } catch (err) {
      setTrackingSearchError('Could not contact tracking gateway.');
    }
  };

  const getStepStatusIndex = (status: string) => {
    const list = ['Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
    return list.indexOf(status);
  };

  // Automatically fetch order histories if user is already logged in on mount
  React.useEffect(() => {
    const token = localStorage.getItem('dsrb_customer_token');
    if (token && customer) {
      fetchOrders(token);
    }
  }, [customer]);

  // Wishlist products
  const wishlistItems = products.filter(p => customer?.wishlist?.includes(p.id));

  // If NOT Logged In, display cohesive Corporate login
  if (!customer) {
    return (
      <div className="max-w-md mx-auto py-12 px-4 text-[#f8fafc]">
        <div className="bg-[#0f172a] border border-[#1e293b] shadow-2xl rounded-2.5xl p-8">
          <div className="text-center mb-6">
            <span className="p-3 bg-[#f59e0b]/10 rounded-2xl inline-block text-[#f59e0b] mb-2 border border-[#f59e0b]/20">
              <User size={32} />
            </span>
            <h2 className="text-2xl font-bold">
              {isRegister ? 'Create Customer Account' : 'Customer Workspace'}
            </h2>
            <p className="text-[#94a3b8] text-xs mt-1 leading-relaxed">
              {isRegister
                ? 'Join DSRB Online Sales for authentic Indian distribution'
                : 'Access your secure order history and track deliveries'}
            </p>
          </div>

          {errorMsg && (
            <div className="bg-rose-950/40 border-l-4 border-rose-650 p-3 mb-4 rounded text-rose-350 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            {isRegister && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#94a3b8] uppercase mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Kumar"
                    className="w-full text-xs font-medium border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#94a3b8] uppercase mb-1">Phone Number</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +91 98765 43210"
                    className="w-full text-xs font-medium border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase mb-1">Email Address</label>
              <input
                type="type"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full text-xs font-medium border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#94a3b8] uppercase mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full text-xs font-medium border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] font-extrabold rounded-xl text-xs transition-all shadow-md shadow-[#f59e0b]/10 cursor-pointer"
            >
              {isRegister ? 'Register & Sign In' : 'Sign In To Account'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-[#1e293b]/50 text-center">
            <button
              onClick={() => setIsRegister(!isRegister)}
              className="text-[#f59e0b] text-xs font-bold hover:underline cursor-pointer"
            >
              {isRegister ? 'Already have an account? Sign In' : 'New distribution partner? Register Now'}
            </button>
          </div>
        </div>

        {/* Global Dispatch Order Tracker for guests */}
        <div className="mt-8 bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 shadow-xl">
          <h3 className="text-sm font-bold text-[#f8fafc] flex items-center gap-2 mb-2">
            <Truck size={16} className="text-[#f59e0b]" />
            Instant Guest Order Tracker
          </h3>
          <p className="text-xs text-[#94a3b8] mb-4 leading-normal">No login required. Track any active dispatch from Marwahi hub</p>
          <form onSubmit={handleTrackSearch} className="flex gap-2">
            <input
              type="text"
              required
              placeholder="e.g. ORD-123456-789"
              value={trackingId}
              onChange={(e) => setTrackingId(e.target.value)}
              className="flex-1 text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-3 py-2 focus:outline-none focus:ring-1 focus:ring-[#f59e0b] text-[#f8fafc]"
            />
            <button
              type="submit"
              className="bg-[#1e293b] hover:bg-[#334155] border border-[#334155] text-white text-xs font-semibold px-4 py-2 rounded-xl transition-all cursor-pointer"
            >
              Track
            </button>
          </form>

          {trackingSearchError && (
            <p className="text-xs text-rose-500 font-medium mt-2">{trackingSearchError}</p>
          )}

          {trackedOrder && (
            <div className="mt-4 bg-[#020617] p-4 rounded-xl border border-[#1e293b]">
              <OrderStepper order={trackedOrder} getStepIndex={getStepStatusIndex} />
            </div>
          )}
        </div>
      </div>
    );
  }

  // LOGGED IN VIEW
  return (
    <div className="max-w-6xl mx-auto py-10 px-4 text-[#f8fafc]">
      {/* Welcome Bar */}
      <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 md:p-8 flex flex-col md:flex-row items-start md:items-center justify-between mb-8 shadow-xl gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20 rounded-2xl flex items-center justify-center font-bold text-lg select-none">
            {customer.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="text-xl md:text-2xl font-bold text-[#f8fafc]">{customer.name}</h1>
            <p className="text-[#94a3b8] text-xs">Customer Code: {customer.id} | {customer.email}</p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="px-4 py-2 bg-[#1e293b] hover:bg-[#334155] text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
        >
          Sign Out Portal
        </button>
      </div>

      {/* Grid segments */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Orders and Tracking */}
        <div className="lg:col-span-2 space-y-8">
          
          {/* Active Orders Track Panel */}
          <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#f8fafc] mb-4 flex items-center gap-2">
              <ShoppingBag className="text-[#f59e0b]" />
              Order History & Delivery Tracking
            </h2>

            {orders.length === 0 ? (
              <div className="text-center py-8 text-[#94a3b8]">
                <p className="text-sm font-medium">No order traces found on this account</p>
                <p className="text-xs mt-1">Start submitting wholesale/retail orders to track dispatches</p>
              </div>
            ) : (
              <div className="divide-y divide-[#1e293b]/40 space-y-6">
                {orders.map((or) => (
                  <div key={or.id} className="pt-4 first:pt-0">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-2 mb-3">
                      <div>
                        <span className="text-[#f8fafc] font-bold text-sm block">Invoice #{or.id}</span>
                        <span className="text-[#94a3b8] text-xs">{new Date(or.createdAt).toLocaleDateString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-[#94a3b8]">Method: <strong className="text-[#f8fafc]">{or.paymentMethod}</strong></span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          or.paymentStatus === 'Completed' ? 'bg-emerald-950/40 text-emerald-450 border border-emerald-900/30' : 'bg-amber-950/40 text-amber-450 border border-amber-900/30'
                        }`}>
                          Payment {or.paymentStatus}
                        </span>
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                          or.shippingStatus === 'Delivered' ? 'bg-emerald-950/40 text-emerald-450' : 'bg-indigo-950/40 text-indigo-450'
                        }`}>
                          {or.shippingStatus}
                        </span>
                      </div>
                    </div>

                    {/* Order Items Summary */}
                    <div className="bg-[#020617] rounded-xl p-3 text-xs text-[#94a3b8] mb-3 space-y-1 border border-[#1e293b]/40">
                      {or.items.map((i, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>{i.name} × {i.quantity}</span>
                          <span className="font-semibold text-[#f8fafc]">₹{i.price * i.quantity}</span>
                        </div>
                      ))}
                      <div className="border-t border-[#1e293b]/45 mt-2 pt-2 flex justify-between font-bold text-[#f59e0b]">
                        <span>Total (GST Inc.)</span>
                        <span>₹{or.totalAmount}</span>
                      </div>
                    </div>

                    {/* Quick Tracking Status stepper inside history */}
                    <div className="bg-[#020617] p-4 rounded-xl border border-[#1e293b]/35">
                      <OrderStepper order={or} getStepIndex={getStepStatusIndex} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Wishlist segment */}
          <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 shadow-xl">
            <h2 className="text-lg font-bold text-[#f8fafc] mb-4 flex items-center gap-2">
              <Heart className="text-[#f59e0b]" />
              Saved Wishlist ({customer.wishlist.length} Items)
            </h2>

            {wishlistItems.length === 0 ? (
              <p className="text-[#94a3b8] text-xs py-4 text-center">Your wishlist is currently idle.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {wishlistItems.map((prod) => (
                  <div key={prod.id} className="border border-[#1e293b] p-3 rounded-xl flex gap-3 items-center bg-[#020617]">
                    <img
                      src={prod.imagePaths[0]}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover bg-[#020617] border border-[#1e293b] flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="text-[#f8fafc] font-bold text-xs truncate block">{prod.name}</span>
                      <span className="text-[#94a3b8] text-[11px] block">{prod.category}</span>
                      <span className="text-[#f59e0b] text-xs font-bold mt-1 block">₹{prod.discountedPrice || prod.price}</span>
                    </div>
                    <button
                      onClick={() => onAddToCart(prod, 1)}
                      className="bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] text-[10px] font-bold px-2 py-1.5 rounded-lg whitespace-nowrap cursor-pointer"
                    >
                      Buy Now
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

        {/* Right Side: Address & Personal Details */}
        <div className="space-y-8">
          
          {/* Address Directory */}
          <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-base font-bold text-[#f8fafc] flex items-center gap-2">
                <MapPin className="text-[#f59e0b]" />
                Shipping Directory
              </h2>
              <button
                onClick={() => setShowAddressForm(!showAddressForm)}
                className="p-1 px-2.5 bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20 hover:bg-[#f59e0b]/25 text-xs rounded-lg flex items-center gap-1 font-semibold transition-all cursor-pointer"
              >
                <Plus size={14} />
                Add
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleAddAddress} className="bg-[#020617] border border-[#1e293b] p-4 rounded-xl mb-4 space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Street Address</label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    placeholder="e.g. Ward No. 3, Main Market"
                    className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-lg px-3 py-2 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">City/Village</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Marwahi"
                      className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-lg px-3 py-2 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Pincode</label>
                    <input
                      type="text"
                      required
                      value={pincode}
                      onChange={(e) => setPincode(e.target.value)}
                      placeholder="e.g. 495115"
                      className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-lg px-3 py-2 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">State</label>
                  <input
                    type="text"
                    disabled
                    value={stateName}
                    className="w-full text-xs border border-[#1e293b]/50 bg-[#1e293b]/30 rounded-lg px-3 py-2 text-[#94a3b8] font-medium"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    className="flex-1 py-1.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Save Address
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(false)}
                    className="py-1.5 px-3 bg-[#1e293b] text-[#f8fafc] hover:bg-[#334155] text-xs rounded-lg cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {customer.addresses.length === 0 ? (
              <p className="text-[#94a3b8] text-xs text-center py-4">No addresses logged yet. Add one for instant checkouts.</p>
            ) : (
              <div className="space-y-3">
                {customer.addresses.map((addr) => (
                  <div key={addr.id} className="border border-[#1e293b] bg-[#020617] p-3 rounded-xl relative hover:border-[#f59e0b]/40 transition-colors">
                    {addr.isDefault && (
                      <span className="absolute top-2 right-2 bg-[#f59e0b]/10 text-[#f59e0b] border border-[#f59e0b]/20 text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                        Default
                      </span>
                    )}
                    <span className="text-[#f8fafc] text-xs block font-medium max-w-[80%]">{addr.street}</span>
                    <span className="text-[#94a3b8] text-xs block">{addr.city}, CG - {addr.pincode}</span>
                    <button
                      onClick={() => handleDeleteAddress(addr.id)}
                      className="text-[#94a3b8] hover:text-rose-500 mt-2 block transition-all text-xs flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <Trash2 size={12} />
                      Remove Address
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Secure details card */}
          <div className="bg-[#0f172a] text-[#94a3b8] rounded-2.5xl p-6 shadow-xl border border-[#1e293b] space-y-4">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Lock size={15} className="text-[#f59e0b]" />
              Security Verification
            </h3>
            <p className="text-xs leading-relaxed text-[#94a3b8]/85">
              Your distribution account is secured using standard cryptographic hashing mechanisms. Authorized transactions are processed through 128-bit SSL pipelines.
            </p>
            <div className="flex items-center gap-2 text-[10px] text-emerald-400 font-bold bg-emerald-950/20 border border-emerald-900/20 p-2 rounded-lg">
              <CheckCircle size={12} />
              Authenticated Active Session
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

// Subordinate Stepper Component
function OrderStepper({ order, getStepIndex }: { order: Order; getStepIndex: (status: string) => number }) {
  const steps = ['Placed', 'Processing', 'Shipped', 'Out for Delivery', 'Delivered'];
  const currentIndex = getStepIndex(order.shippingStatus);

  if (order.shippingStatus === 'Cancelled') {
    return (
      <div className="bg-rose-950/40 border border-rose-900 p-3 rounded-lg text-rose-350 text-xs font-semibold flex items-center gap-2">
        <Clock size={14} />
        This dispatch has been marked Cancelled. Any inventory reserves have been automatic restored.
      </div>
    );
  }

  if (order.shippingStatus === 'Returned') {
    return (
      <div className="bg-[#1e293b] border border-[#1e293b] p-3 rounded-lg text-slate-300 text-xs font-semibold flex items-center gap-2">
        <Clock size={14} />
        Returned. Materials received back at Marwahi warehouse. Standard refund is active.
      </div>
    );
  }

  return (
    <div className="py-4 mt-2">
      <p className="text-[#94a3b8]/80 font-bold text-[10px] uppercase mb-3">Live Sourcing Roadmap:</p>
      
      {/* Visual Line */}
      <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        {steps.map((step, idx) => {
          const isDone = idx <= currentIndex;
          const isCurrent = idx === currentIndex;
          return (
            <div key={idx} className="flex md:flex-col items-center gap-2 text-left md:text-center flex-1">
              {/* node circle */}
              <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                isCurrent 
                  ? 'bg-[#f59e0b] text-[#020617] animate-pulse shadow-md shadow-[#f59e0b]/20' 
                  : isDone 
                    ? 'bg-emerald-600 text-white' 
                    : 'bg-[#1e293b] text-[#94a3b8]'
              }`}>
                {idx + 1}
              </div>
              <div className="min-w-0">
                <span className={`text-[11px] font-bold block ${isCurrent ? 'text-[#f59e0b]' : isDone ? 'text-[#f8fafc]' : 'text-[#94a3b8]'}`}>
                  {step}
                </span>
                {isCurrent && (
                  <span className="text-[9px] text-[#f59e0b]/90 font-medium block md:hidden">Current Hub Segment</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
