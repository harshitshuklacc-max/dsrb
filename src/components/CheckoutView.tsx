/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShoppingCart, Trash2, ArrowRight, Tag, Landmark, ShieldCheck, MapPin, PhoneCall, Info } from 'lucide-react';
import { Customer, Product } from '../types';

interface CheckoutViewProps {
  cart: { productId: string; quantity: number; variants?: Record<string, string> }[];
  products: Product[];
  customer: Customer | null;
  onUpdateCartQty: (productId: string, quantity: number, variants?: Record<string, string>) => void;
  onRemoveFromCart: (productId: string, variants?: Record<string, string>) => void;
  onOrderCompleted: (orderId: string) => void;
}

export default function CheckoutView({
  cart,
  products,
  customer,
  onUpdateCartQty,
  onRemoveFromCart,
  onOrderCompleted
}: CheckoutViewProps) {
  // Form states
  const [shippingName, setShippingName] = useState(customer?.name || '');
  const [shippingEmail, setShippingEmail] = useState(customer?.email || '');
  const [shippingPhone, setShippingPhone] = useState(customer?.phone || '');
  const [streetAddress, setStreetAddress] = useState(customer?.addresses[0]?.street || '');
  const [cityName, setCityName] = useState(customer?.addresses[0]?.city || '');
  const [stateName, setStateName] = useState(customer?.addresses[0]?.state || 'Chhattisgarh');
  const [pincodeVal, setPincodeVal] = useState(customer?.addresses[0]?.pincode || '');

  // Payment states
  const [paymentMethod, setPaymentMethod] = useState<'Razorpay' | 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking' | 'COD'>('COD');
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; percent: number; discount: number } | null>(null);
  const [couponError, setCouponError] = useState('');

  // Submit states
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Calculate items
  const cartItems = cart.map(item => {
    const product = products.find(p => p.id === item.productId);
    return {
      ...item,
      product
    };
  }).filter(item => item.product !== undefined);

  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.product!.discountedPrice || item.product!.price;
    return sum + price * item.quantity;
  }, 0);

  // Validate coupon
  const handleApplyCoupon = async () => {
    setCouponError('');
    if (!couponCode.trim()) return;

    try {
      const res = await fetch('/api/coupons');
      if (res.ok) {
        const data = await res.json();
        const found = data.coupons.find((c: any) => c.code.toUpperCase() === couponCode.toUpperCase().trim());
        
        if (!found) {
          setCouponError('Invalid or inactive coupon code.');
          setAppliedCoupon(null);
          return;
        }

        if (subtotal < found.minOrderAmount) {
          setCouponError(`Min order amount to use this coupon is ₹${found.minOrderAmount}.`);
          setAppliedCoupon(null);
          return;
        }

        const calculatedDisc = Math.min((subtotal * found.discountPercent) / 100, found.maxDiscount);
        setAppliedCoupon({
          code: found.code,
          percent: found.discountPercent,
          discount: Math.round(calculatedDisc)
        });
      }
    } catch (e) {
      setCouponError('Could not connect to coupon system.');
    }
  };

  // Final Calculations
  const discountAmount = appliedCoupon ? appliedCoupon.discount : 0;
  const finalTotal = subtotal - discountAmount;
  
  // statutory 18% CGST & SGST calculated breakout
  const gstBreakout = Math.round((finalTotal - finalTotal / 1.18) * 100) / 100;

  // Sync profile details if customer logs in or switches default address
  React.useEffect(() => {
    if (customer) {
      if (!shippingName) setShippingName(customer.name);
      if (!shippingEmail) setShippingEmail(customer.email);
      if (!shippingPhone) setShippingPhone(customer.phone);
      if (customer.addresses.length > 0) {
        const def = customer.addresses.find(a => a.isDefault) || customer.addresses[0];
        setStreetAddress(def.street);
        setCityName(def.city);
        setStateName(def.state);
        setPincodeVal(def.pincode);
      }
    }
  }, [customer]);

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError('');

    if (cartItems.length === 0) {
      setCheckoutError('Your Shopping Basket is empty.');
      return;
    }

    if (!streetAddress || !cityName || !pincodeVal) {
      setCheckoutError('Please populate correct distribution coordinates and pincode.');
      return;
    }

    setIsSubmitting(true);
    const token = localStorage.getItem('dsrb_customer_token');

    const payload = {
      customerName: shippingName,
      customerEmail: shippingEmail,
      customerPhone: shippingPhone,
      address: {
        street: streetAddress,
        city: cityName,
        state: stateName,
        pincode: pincodeVal
      },
      items: cartItems.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
        variantSelected: item.variants || {}
      })),
      paymentMethod,
      couponCode: appliedCoupon ? appliedCoupon.code : undefined
    };

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || 'Checkout process met an unexpected blocker.');
        setIsSubmitting(false);
        return;
      }

      onOrderCompleted(data.orderId);
    } catch (err: any) {
      setCheckoutError('Failed to establish transaction channel: ' + err.message);
      setIsSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div className="max-w-md mx-auto py-16 px-4 text-center text-[#94a3b8]">
        <span className="p-4 bg-[#020617] border border-[#1e293b] text-[#f59e0b] rounded-full inline-block mb-3">
          <ShoppingCart size={32} />
        </span>
        <h2 className="text-xl font-bold text-[#f8fafc]">Your Basket is Empty</h2>
        <p className="text-xs mt-1">Explore our product catalog and categories to start wholesale sourcing.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-10 px-4 text-[#f8fafc]">
      <h1 className="text-2xl md:text-3xl font-bold mb-8 flex items-center gap-3">
        <ShoppingCart className="text-[#f59e0b]" />
        Transaction Checkout & Allocation
      </h1>

      {checkoutError && (
        <div className="bg-rose-950/40 border-l-4 border-rose-600 p-3 mb-6 rounded text-rose-350 text-xs font-semibold">
          {checkoutError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Side: Delivery Details & Payment Select */}
        <div className="lg:col-span-2 space-y-8">
          
          <form id="checkout-form" onSubmit={handleCreateOrder} className="space-y-8">
            {/* Delivery address details */}
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 shadow-xl">
              <h2 className="text-base font-bold mb-4 flex items-center gap-2">
                <MapPin className="text-[#f59e0b]" size={18} />
                Sourcing Distribution Destination
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Partner Full Name</label>
                  <input
                    type="text"
                    required
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    placeholder="Enter dispatch recipient"
                    className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Phone Contact</label>
                  <input
                    type="text"
                    required
                    value={shippingPhone}
                    onChange={(e) => setShippingPhone(e.target.value)}
                    placeholder="+91 93996 27673"
                    className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Audit Email (Optional)</label>
                  <input
                    type="email"
                    value={shippingEmail}
                    onChange={(e) => setShippingEmail(e.target.value)}
                    placeholder="partner@dsrbtrading.com"
                    className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>

                <div className="md:col-span-2 border-t border-[#1e293b]/50 my-2 pt-2"></div>

                <div className="md:col-span-2">
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Delivery Street Address</label>
                  <input
                    type="text"
                    required
                    value={streetAddress}
                    onChange={(e) => setStreetAddress(e.target.value)}
                    placeholder="Warehouse details, Shop No, Landmark"
                    className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">City/Village</label>
                  <input
                    type="text"
                    required
                    value={cityName}
                    onChange={(e) => setCityName(e.target.value)}
                    placeholder="Marwahi"
                    className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none focus:ring-1 focus:ring-[#f59e0b]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Pincode (Chhattisgarh)</label>
                  <input
                    type="text"
                    required
                    value={pincodeVal}
                    onChange={(e) => setPincodeVal(e.target.value)}
                    placeholder="495115"
                    className="w-full text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-4 py-2.5 text-[#f8fafc] focus:outline-none custody-pincode"
                  />
                </div>
              </div>
            </div>

            {/* Payment integrations */}
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 shadow-xl">
              <h2 className="text-base font-bold mb-4 flex items-center gap-2">
                <Landmark className="text-[#f59e0b]" size={18} />
                Secured Payment Integration
              </h2>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { id: 'COD', title: 'Cash On Delivery (COD)', desc: 'Settle at your warehouse entrance' },
                  { id: 'Razorpay', title: 'Razorpay Secure Checkout', desc: 'Pre-auth with cards or local banks' },
                  { id: 'UPI', title: 'Unified Payments Interface (UPI)', desc: 'Instant dispatch via BHIM/GPay' },
                  { id: 'Credit Card', title: 'Credit / Debit Cards', desc: 'Secure 3D-secure network payment' }
                ].map((pay) => (
                  <label
                    key={pay.id}
                    onClick={() => setPaymentMethod(pay.id as any)}
                    className={`flex items-start gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                      paymentMethod === pay.id
                        ? 'border-[#f59e0b] bg-[#f59e0b]/5 ring-1 ring-[#f59e0b]/20'
                        : 'border-[#1e293b] bg-[#020617] hover:bg-[#1e293b]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="payment_select"
                      checked={paymentMethod === pay.id}
                      onChange={() => {}}
                      className="mt-1 accent-[#f59e0b] focus:ring-0"
                    />
                    <div>
                      <span className="font-bold text-xs block text-[#f8fafc]">{pay.title}</span>
                      <span className="text-[10px] text-[#94a3b8] block leading-tight">{pay.desc}</span>
                    </div>
                  </label>
                ))}
              </div>

              {/* Secure sandbox alert */}
              <div className="mt-6 flex gap-3 bg-[#020617] border border-[#1e293b] rounded-xl p-4 text-[#94a3b8]">
                <Info size={16} className="text-[#f59e0b] flex-shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <span className="font-bold block text-[#f8fafc]">Developer Secure Sandbox Activated</span>
                  <p className="text-[11px] leading-relaxed text-[#94a3b8]/80">
                    Integration gateways (Razorpay framework, UPI deep links) are configured in secure testing mode. Funds are simulated and auto-allocated immediately.
                  </p>
                </div>
              </div>
            </div>
          </form>

        </div>

        {/* Right Side: Order Receipt Ledger */}
        <div className="space-y-6">
          
          {/* Basket Overview */}
          <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 shadow-xl">
            <h3 className="text-base font-bold mb-4 pb-2 border-b border-[#1e293b]">
              Allocated Sourcing Items
            </h3>

            <div className="space-y-4 max-h-60 overflow-y-auto pr-1 mb-4">
              {cartItems.map((item, idx) => {
                const prod = item.product!;
                const activePrice = prod.discountedPrice || prod.price;
                return (
                  <div key={idx} className="flex gap-3 items-start text-xs border-b border-[#1e293b]/40 pb-3 last:border-0 last:pb-0">
                    <img
                      src={prod.imagePaths[0]}
                      alt={prod.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover bg-[#020617] border border-[#1e293b] flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-[#f8fafc] truncate block">{prod.name}</span>
                      {item.variants && Object.keys(item.variants).length > 0 && (
                        <span className="text-[#94a3b8]/75 text-[10px] block font-semibold">
                          {Object.entries(item.variants).map(([k, v]) => `${k}: ${v}`).join(' | ')}
                        </span>
                      )}
                      <div className="flex justify-between items-center mt-1">
                        <span className="text-[#94a3b8] text-[11px]">{item.quantity} × ₹{activePrice}</span>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onUpdateCartQty(prod.id, Math.max(1, item.quantity - 1), item.variants)}
                            className="bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] px-1.5 py-0.5 rounded text-[10px] font-bold"
                          >
                            -
                          </button>
                          <span className="font-bold text-[#f8fafc]">{item.quantity}</span>
                          <button
                            onClick={() => onUpdateCartQty(prod.id, item.quantity + 1, item.variants)}
                            className="bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] px-1.5 py-0.5 rounded text-[10px] font-bold"
                          >
                            +
                          </button>
                          <button
                            onClick={() => onRemoveFromCart(prod.id, item.variants)}
                            className="text-[#94a3b8] hover:text-rose-500 transition-all font-semibold"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Promo Codes */}
            <div className="border-t border-[#1e293b] pt-4 mt-4 space-y-2">
              <span className="text-[10px] font-bold text-[#94a3b8] uppercase block">Promotional Coupon</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="e.g. DSRBWELCOME"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="flex-1 text-xs border border-[#1e293b] bg-[#020617] rounded-xl px-3 py-2 uppercase placeholder:normal-case font-bold text-[#f8fafc] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] text-xs font-bold px-3 py-2 rounded-xl transition-all"
                >
                  Verify
                </button>
              </div>
              {couponError && <p className="text-[10px] text-rose-500 font-semibold">{couponError}</p>}
              {appliedCoupon && (
                <p className="text-[10px] text-[#f59e0b] font-bold flex items-center gap-1">
                  <Tag size={12} />
                  Code {appliedCoupon.code} matches: -{appliedCoupon.percent}% saved!
                </p>
              )}
            </div>

            {/* Total summary breakouts - Mandatory GST indicators */}
            <div className="border-t border-[#1e293b] pt-4 mt-6 space-y-2 text-xs text-[#94a3b8]">
              <div className="flex justify-between">
                <span>Sub-Total</span>
                <span className="font-semibold text-[#f8fafc]">₹{subtotal}</span>
              </div>
              {appliedCoupon && (
                <div className="flex justify-between text-amber-500 font-medium">
                  <span>Coupon Deduction</span>
                  <span>-₹{appliedCoupon.discount}</span>
                </div>
              )}
              
              <div className="border-t border-dashed border-[#1e293b]/40 my-2"></div>
              
              {/* Mandatory CGST / SGST breakdown layout */}
              <div className="flex justify-between text-[11px] text-[#94a3b8]/80">
                <span>CGST (9% internal)</span>
                <span>₹{Math.round(gstBreakout / 2 * 100) / 100}</span>
              </div>
              <div className="flex justify-between text-[11px] text-[#94a3b8]/80 mb-2">
                <span>SGST (9% internal)</span>
                <span>₹{Math.round(gstBreakout / 2 * 100) / 100}</span>
              </div>

              <div className="flex justify-between text-base font-bold text-[#f59e0b] pt-2 border-t border-[#1e293b]">
                <span>Grand Total (GST Inc.)</span>
                <span>₹{finalTotal}</span>
              </div>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={isSubmitting}
              className="w-full mt-6 py-3 bg-[#f59e0b] hover:bg-[#d97706] active:scale-95 text-[#020617] text-sm font-bold rounded-xl transition-all flex items-center justify-center gap-2 shadow-lg shadow-[#f59e0b]/10 cursor-pointer"
            >
              {isSubmitting ? (
                'Processing Allocation...'
              ) : (
                <>
                  Confirm Placement & Dispatch
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </div>

          <div className="bg-[#020617] border border-[#1e293b] rounded-2xl p-4 text-xs text-[#94a3b8] space-y-2">
            <span className="font-bold text-[#f8fafc] block flex items-center gap-1.5">
              <ShieldCheck size={14} className="text-[#f59e0b]" />
              Corporate Dispatch Guarantee
            </span>
            <p className="leading-relaxed">
              Wholesales allocated directly from our primary distribution hub in Marwahi are protected by a 7-day verified returns period.
            </p>
          </div>

        </div>

      </div>
    </div>
  );
}
