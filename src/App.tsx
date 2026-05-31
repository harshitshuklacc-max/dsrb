/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  ShoppingBag, PhoneCall, UserCheck, ShieldCheck, HelpCircle, Landmark, Truck,
  Menu, X, MessageCircle, Star, Sparkles, Building, ArrowRight, Heart
} from 'lucide-react';
import { Product, Category, Customer } from './types';
import ShopView from './components/ShopView';
import CheckoutView from './components/CheckoutView';
import CustomerDashboard from './components/CustomerDashboard';
import PoliciesView from './components/PoliciesView';
import AdminPanel from './components/AdminPanel';

export default function App() {
  const [activeTab, setActiveTab] = useState<'home' | 'shop' | 'checkout' | 'customer' | 'policies' | 'admin'>('home');
  
  // Policies subtab
  const [activePolicySubtab, setActivePolicySubtab] = useState<'privacy' | 'terms' | 'refund'>('privacy');

  // Global Sourcing states
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [customer, setCustomer] = useState<Customer | null>(null);
  
  // Shopping Basket state
  const [cart, setCart] = useState<{ productId: string; quantity: number; variants?: Record<string, string> }[]>([]);
  
  // Focus item detail configuration
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Mobile menu trigger
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Pull catalog elements on startup
  const fetchAllData = async () => {
    try {
      const resP = await fetch('/api/products');
      if (resP.ok) {
        const d = await resP.json();
        setProducts(d.products);
      }
      const resC = await fetch('/api/categories');
      if (resC.ok) {
        const d = await resC.json();
        setCategories(d.categories);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchAllData();

    // Recover cached customer token
    const cachedProfile = localStorage.getItem('dsrb_customer_profile');
    if (cachedProfile) {
      try {
        const parsed = JSON.parse(cachedProfile);
        setCustomer(parsed);
        if (parsed.cart) setCart(parsed.cart);
      } catch (e) {
        console.error(e);
      }
    }
  }, []);

  const handleSyncCustomerProfile = (updates: Partial<Customer>) => {
    if (!customer) return;
    const merged = { ...customer, ...updates };
    setCustomer(merged);
    localStorage.setItem('dsrb_customer_profile', JSON.stringify(merged));
    if (updates.cart) {
      setCart(updates.cart);
    }
  };

  const handleUpdateCartQty = async (pId: string, qty: number, variants?: Record<string, string>) => {
    let updated = [...cart];
    const matchIdx = updated.findIndex((item) => {
      const sameId = item.productId === pId;
      const sameVariants = JSON.stringify(item.variants || {}) === JSON.stringify(variants || {});
      return sameId && sameVariants;
    });

    if (matchIdx >= 0) {
      updated[matchIdx].quantity = qty;
    } else {
      updated.push({ productId: pId, quantity: qty, variants });
    }

    setCart(updated);

    // Sync to backend if customer is authenticated
    const token = localStorage.getItem('dsrb_customer_token');
    if (token) {
      try {
        const res = await fetch('/api/customer/profile/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ cart: updated })
        });
        if (res.ok) {
          const data = await res.json();
          handleSyncCustomerProfile({ cart: data.customer.cart });
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      // Just save to local storage
      if (customer) {
        handleSyncCustomerProfile({ cart: updated });
      }
    }
  };

  const handleRemoveFromCart = async (pId: string, variants?: Record<string, string>) => {
    const updated = cart.filter((item) => {
      const sameId = item.productId === pId;
      const sameVariants = JSON.stringify(item.variants || {}) === JSON.stringify(variants || {});
      return !(sameId && sameVariants);
    });

    setCart(updated);

    const token = localStorage.getItem('dsrb_customer_token');
    if (token) {
      try {
        const res = await fetch('/api/customer/profile/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ cart: updated })
        });
        if (res.ok) {
          const data = await res.json();
          handleSyncCustomerProfile({ cart: data.customer.cart });
        }
      } catch (e) {
        console.error(e);
      }
    } else {
      if (customer) {
        handleSyncCustomerProfile({ cart: updated });
      }
    }
  };

  // Quick action from bento/hero
  const handleFeaturedQuickAdd = (prod: Product) => {
    handleUpdateCartQty(prod.id, 1);
    alert(`${prod.name} successfully allocated in your sourcing basket.`);
  };

  const activeCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-[#020617] text-[#f8fafc] flex flex-col justify-between font-sans">
      
      {/* 1. TOP UTILITY HEADER (Indian trade indicators) */}
      <div className="bg-[#020617] text-[#94a3b8] text-[10px] px-4 py-2 font-mono flex flex-col sm:flex-row justify-between items-center gap-2 border-b border-[#1e293b]">
        <div className="flex items-center gap-4">
          <span>📍 Sourcing Base: Marwahi, Chhattisgarh, India </span>
          <span className="hidden md:inline">📞 Tel: +91 93996 27673</span>
        </div>
        <div className="flex gap-4 items-center">
          <span className="text-[#f59e0b] font-bold">● Central India Logistics Connection Live</span>
          <button
            onClick={() => setActiveTab('admin')}
            className="text-[#94a3b8] hover:text-[#f59e0b] transition-colors font-semibold uppercase hover:underline"
          >
            Terminal Portal
          </button>
        </div>
      </div>

      {/* 2. CHROME NAVIGATION MENU */}
      <header className="bg-[#0f172a]/95 backdrop-blur-md border-b border-[#1e293b] sticky top-0 z-40 transition-all text-[#f8fafc]">
        <div className="max-w-7xl mx-auto px-4 py-4 flex justify-between items-center">
          
          {/* Brand branding */}
          <div onClick={() => setActiveTab('home')} className="flex items-center gap-2.5 cursor-pointer select-none">
            <span className="bg-[#f59e0b] text-[#020617] p-2 rounded-xl text-xs font-black tracking-tight flex items-center justify-center min-w-[32px] h-[32px]">
              D
            </span>
            <div>
              <span className="font-extrabold text-sm md:text-base text-[#f8fafc] tracking-tight block">DSRB MARKETING</span>
              <span className="text-[10px] text-[#94a3b8] font-semibold block leading-none">Trading, Wholesale & Distribution</span>
            </div>
          </div>

          {/* Desktop navigations */}
          <nav className="hidden lg:flex items-center gap-7 text-xs font-bold text-[#94a3b8]">
            <button onClick={() => setActiveTab('home')} className={`hover:text-[#f8fafc] cursor-pointer transition-colors ${activeTab === 'home' ? 'text-[#f59e0b] font-extrabold' : ''}`}>Corporate Hub</button>
            <button onClick={() => setActiveTab('shop')} className={`hover:text-[#f8fafc] cursor-pointer transition-colors ${activeTab === 'shop' ? 'text-[#f59e0b] font-extrabold' : ''}`}>Material Catalog</button>
            <button onClick={() => { setActiveTab('policies'); setActivePolicySubtab('privacy'); }} className={`hover:text-[#f8fafc] cursor-pointer transition-colors ${activeTab === 'policies' ? 'text-[#f59e0b] font-extrabold' : ''}`}>Legal Provisions</button>
            <button onClick={() => setActiveTab('customer')} className={`hover:text-[#f8fafc] cursor-pointer transition-colors ${activeTab === 'customer' ? 'text-[#f59e0b] font-extrabold' : ''}`}>Partner Account</button>
          </nav>

          {/* Right hand drawer details */}
          <div className="flex items-center gap-3">
            
            {/* Basket summary quick toggle button */}
            <button
              onClick={() => setActiveTab('checkout')}
              className="p-2 bg-[#1e293b] hover:bg-[#334155] rounded-xl flex items-center gap-2 cursor-pointer border border-[#1e293b] text-[#f8fafc] font-bold text-xs transition-colors"
            >
              <ShoppingBag size={15} className="text-[#f59e0b]" />
              <span className="hidden sm:inline">Sourcing Basket</span>
              <span className="bg-[#f59e0b] text-[#020617] px-1.5 py-0.5 rounded-full text-[10px]">
                {activeCartCount}
              </span>
            </button>

            {/* Mobile menu trigger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 text-[#94a3b8] hover:text-[#f8fafc] cursor-pointer"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile menu content drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#0f172a] border-t border-[#1e293b] p-4 space-y-3.5 flex flex-col text-xs font-bold text-[#f8fafc] shadow-lg">
            <button onClick={() => { setActiveTab('home'); setMobileMenuOpen(false); }} className="hover:text-[#f59e0b] text-left py-1">Corporate Hub</button>
            <button onClick={() => { setActiveTab('shop'); setMobileMenuOpen(false); }} className="hover:text-[#f59e0b] text-left py-1">Material Catalog</button>
            <button onClick={() => { setActiveTab('policies'); setActivePolicySubtab('privacy'); setMobileMenuOpen(false); }} className="hover:text-[#f59e0b] text-left py-1">Legal Provisions</button>
            <button onClick={() => { setActiveTab('customer'); setMobileMenuOpen(false); }} className="hover:text-[#f59e0b] text-left py-1">Partner Account</button>
            <button onClick={() => { { setActiveTab('admin'); setMobileMenuOpen(false); } }} className="text-[#f59e0b] text-left font-black py-1">Terminal Portal</button>
          </div>
        )}
      </header>

      {/* 3. DYNAMIC WORKSPACE ROUTER VIEW */}
      <main className="flex-1 bg-[#020617]">

        {/* TAB 1: IMMERSIVE LANDING HOME HUB */}
        {activeTab === 'home' && (
          <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in pb-16">
            
            {/* Bento Grid Container */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              
              {/* Card 1: Hero Distributed Trading Co. (col-span-3) */}
              <div className="md:col-span-3 min-h-[340px] bg-gradient-to-br from-[#0f172a] to-[#1e1b4b] border border-[#1e293b] rounded-2.5xl p-6 md:p-8 flex flex-col justify-between relative overflow-hidden shadow-2xl">
                <div className="absolute top-0 right-0 w-80 h-80 bg-[#f59e0b]/5 rounded-full blur-3xl pointer-events-none"></div>
                
                <div className="space-y-4">
                  <span className="inline-block bg-[#f59e0b]/10 text-[#f59e0b] px-3.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border border-[#f59e0b]/20">
                    Enterprise Trading & Distribution
                  </span>
                  
                  <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-[#f8fafc] leading-tight max-w-2xl">
                    Multi-Category Distribution & <span className="text-[#f59e0b]">Wholesale Excellence.</span>
                  </h1>
                  
                  <p className="text-[#94a3b8] text-sm md:text-base leading-relaxed max-w-2xl">
                    DSRB Marketing Trading & Co. Ltd. empowers businesses in Chhattisgarh with real-time inventory sourcing, logistics coordination, and direct agricultural channels.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                  <div className="bg-[#020617]/50 border border-[#1e293b] p-4 rounded-xl">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Industry Focus</span>
                    <span className="text-sm font-semibold text-[#f8fafc] block mt-1">Consumer Goods, Agro & Logistics</span>
                  </div>
                  <div className="bg-[#020617]/50 border border-[#1e293b] p-4 rounded-xl">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Business Type</span>
                    <span className="text-sm font-semibold text-[#f8fafc] block mt-1">Wholesale, Retail & Distribution</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-6 mt-4 border-t border-[#1e293b]/50">
                  <button
                    onClick={() => setActiveTab('shop')}
                    className="px-6 py-2.5 bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] font-bold rounded-xl text-xs flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-[#f59e0b]/10"
                  >
                    Browse Sourcing Materials
                    <ArrowRight size={14} />
                  </button>
                  <button
                    onClick={() => setActiveTab('customer')}
                    className="px-6 py-2.5 bg-[#1e293b] border border-[#334155] text-[#f8fafc] hover:bg-[#334155] rounded-xl text-xs font-bold transition-all cursor-pointer"
                  >
                    Partner Login
                  </button>
                </div>
              </div>

              {/* Card 2: Logistics & Operations (col-span-1) */}
              <div className="md:col-span-1 bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 flex flex-col justify-between shadow-lg">
                <div>
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Operational Logistics</span>
                  <div className="text-3xl font-black text-[#f59e0b] tracking-tight mt-2">
                    7-Day
                  </div>
                  <div className="text-[11px] font-bold text-[#f59e0b]/95 flex items-center gap-1 mt-1">
                    Verified Return Period
                  </div>
                </div>

                <div className="border-t border-[#1e293b] pt-6 mt-6">
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Dispatch Location</span>
                  <div className="text-xl font-extrabold text-[#f8fafc] mt-1">
                    Marwahi Hub
                  </div>
                  <span className="text-[10px] text-[#94a3b8] block mt-0.5">Direct transport from central facilities</span>
                </div>
              </div>

              {/* Card 3: Featured Catalog (col-span-2) */}
              <div className="md:col-span-2 bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 flex flex-col justify-between shadow-lg">
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Featured Materials</span>
                    <button
                      onClick={() => setActiveTab('shop')}
                      className="text-[11px] font-bold text-[#f59e0b] hover:underline"
                    >
                      View Catalog
                    </button>
                  </div>

                  <div className="space-y-4">
                    {products.filter(p => p.status === 'Published').slice(0, 3).map((prod) => (
                      <div key={prod.id} className="flex items-center gap-4 py-3 border-b border-[#1e293b]/50 last:border-0">
                        <img 
                          src={prod.imagePaths[0]} 
                          alt="" 
                          className="w-11 h-11 rounded-lg object-cover bg-[#020617] border border-[#1e293b] shrink-0" 
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-semibold text-xs text-[#f8fafc] block truncate">{prod.name}</span>
                          <span className="text-[10px] text-[#94a3b8] block truncate">{prod.category} • SKU: {prod.sku}</span>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-bold text-xs text-[#f59e0b]">₹{prod.discountedPrice || prod.price}</div>
                          <button
                            onClick={() => handleFeaturedQuickAdd(prod)}
                            className="text-[10px] font-bold bg-[#1e293b] text-[#f8fafc] hover:bg-[#f59e0b] hover:text-[#020617] px-2 py-1 rounded transition-colors mt-1 block"
                          >
                            Allocate
                          </button>
                        </div>
                      </div>
                    ))}
                    {products.filter(p => p.status === 'Published').length === 0 && (
                      <p className="text-xs text-[#94a3b8] italic text-center py-6">No materials published yet.</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Card 4: Inventory Health Progress (col-span-2) */}
              <div className="md:col-span-2 bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 flex flex-col justify-between shadow-lg">
                <div>
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Hub Inventory Metrics</span>
                  
                  <div className="mt-4 bg-[#020617]/50 border border-[#1e293b] p-4 rounded-xl space-y-4">
                    <div className="flex justify-between items-center text-xs">
                      <span className="text-[#f8fafc] font-medium">Main Sourcing Warehousing System</span>
                      <span className="text-[#f59e0b] font-bold">92%</span>
                    </div>
                    <div className="h-2.5 bg-[#020617] border border-[#1e293b] rounded-full overflow-hidden">
                      <div className="h-full bg-gradient-to-r from-[#f59e0b] to-[#d97706] rounded-full" style={{ width: '92%' }}></div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 mt-4">
                    <div className="text-center p-2.5 bg-[#1e293b]/55 rounded-lg border border-[#1e293b]/30">
                      <span className="text-[#94a3b8] text-[9px] uppercase font-bold block">Compliance</span>
                      <span className="text-xs font-semibold text-emerald-400 block mt-0.5">GST 18% Compliant</span>
                    </div>
                    <div className="text-center p-2.5 bg-[#1e293b]/55 rounded-lg border border-[#1e293b]/30">
                      <span className="text-[#94a3b8] text-[9px] uppercase font-bold block">Ineligibles</span>
                      <span className="text-xs font-semibold text-[#f8fafc] block mt-0.5">0 Defective Logs</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 5: Geographic Operations Coordinates (col-span-2) */}
              <div className="md:col-span-2 bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 flex flex-col justify-between shadow-lg">
                <div>
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Geographic Sourcing Quarters</span>
                  <div className="text-lg font-bold text-[#f8fafc] mt-3">
                    Marwahi, Chhattisgarh, India
                  </div>
                  <p className="text-xs text-[#94a3b8] mt-1">
                    Central Distribution network across Chhattisgarh and neighboring Bilaspur trade sectors.
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-[#1e293b]/40 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-[10px] text-[#94a3b8] font-mono">
                    Zone Key ID: <span className="text-[#f59e0b]">DSRB-CENTRAL-IN</span>
                  </div>
                  <a
                    href="https://maps.google.com/?q=Marwahi+Chhattisgarh"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full sm:w-auto text-center px-4 py-1.5 bg-[#1e293b] hover:bg-[#334155] border border-[#334155] text-xs text-[#f8fafc] font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    Open Directions Map
                  </a>
                </div>
              </div>

              {/* Card 6: Dynamic Admin System Status (col-span-1) */}
              <div className="md:col-span-1 bg-[#1e293b] border border-[#1e293b] rounded-2.5xl p-6 flex flex-col justify-between shadow-lg">
                <div>
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Authorized Staff Console</span>
                  
                  <div className="mt-4 space-y-3 bg-[#020617]/50 p-3.5 rounded-xl border border-[#020617]/30">
                    <div className="text-xs font-bold text-[#94a3b8] mb-1">Approval Queue Status</div>
                    <div className="flex justify-between text-[11px] text-amber-300 font-bold">
                      <span>● Drafts Queue:</span>
                      <span>{products.filter(p => p.status === 'Draft').length} Drafts</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-emerald-400 font-bold pt-1">
                      <span>● Published Active:</span>
                      <span>{products.filter(p => p.status === 'Published').length} Active</span>
                    </div>
                  </div>
                </div>

                <div className="pt-6">
                  <button
                    onClick={() => setActiveTab('admin')}
                    className="w-full text-center py-2 bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] font-extrabold text-[11px] rounded-lg cursor-pointer uppercase transition-all"
                  >
                    Admin Controller Console
                  </button>
                </div>
              </div>

              {/* Card 7: Support & Trade Desk (col-span-1) */}
              <div className="md:col-span-1 bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 flex flex-col justify-between shadow-lg">
                <div>
                  <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Corporate Desk Contact</span>
                  <div className="text-sm font-extrabold text-[#f8fafc] mt-3">
                    +91 93996 27673
                  </div>
                  <p className="text-[11px] text-[#94a3b8] mt-1">
                    Direct wholesale allocations and GST invoice setups.
                  </p>
                </div>

                <div className="mt-5">
                  <a
                    href="https://wa.me/919399627673"
                    target="_blank"
                    rel="noreferrer"
                    className="w-full text-center py-2 bg-[#25d366] hover:bg-[#22c35e] text-[#020617] font-extrabold text-[11px] rounded-lg cursor-pointer uppercase transition-all flex items-center justify-center gap-1.5"
                  >
                    WhatsApp Support Desk
                  </a>
                </div>
              </div>

            </div>

            {/* Quality Sourcing Pillars (row layout) */}
            <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 md:p-8 shadow-xl mt-8">
              <div className="text-center space-y-1 mb-8">
                <span className="text-[11px] font-bold text-[#f59e0b] uppercase tracking-widest block">Sourcing Authenticity Parameters</span>
                <h2 className="text-xl md:text-2xl font-black text-[#f8fafc] tracking-tight">Our Sourcing Pillars of India</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { title: 'Statutory GST Billing', desc: 'Itemized 18% GST billing breakdown (CGST/SGST split logs) generated automatically instantly upon checkout settlement.', icon: Landmark },
                  { title: 'Corporate Wholesales', desc: 'Securely packed containers shipped from our central warehouse network in Chhattisgarh, protecting volatile goods and textiles.', icon: Building },
                  { title: 'Full Verification Trails', desc: 'No items are publicly published until hand-verified and authorized as draft lists by staff, preventing fake records.', icon: ShieldCheck }
                ].map((pillar, i) => {
                  const Icon = pillar.icon;
                  return (
                    <div key={i} className="bg-[#020617] border border-[#1e293b] p-5 rounded-2xl space-y-3 shadow-md hover:border-[#f59e0b] transition-all">
                      <span className="p-2.5 bg-[#f59e0b]/10 text-[#f59e0b] rounded-lg inline-block">
                        <Icon size={18} />
                      </span>
                      <h3 className="font-bold text-xs text-[#f8fafc] block">{pillar.title}</h3>
                      <p className="text-[#94a3b8] text-[11px] leading-relaxed">{pillar.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: SHOP CATALOG VIEW */}
        {activeTab === 'shop' && (
          <ShopView
            products={products}
            categories={categories}
            customer={customer}
            onSyncProfile={handleSyncCustomerProfile}
            onAddToCart={(prod, qty, vars) => handleUpdateCartQty(prod.id, qty, vars)}
            selectedProductId={selectedProductId}
            onClearSelectedProduct={() => setSelectedProductId(null)}
            onSelectProduct={(id) => setSelectedProductId(id)}
          />
        )}

        {/* TAB 3: SECURED TRANSACTION CHECKOUT */}
        {activeTab === 'checkout' && (
          <CheckoutView
            cart={cart}
            products={products}
            customer={customer}
            onUpdateCartQty={handleUpdateCartQty}
            onRemoveFromCart={handleRemoveFromCart}
            onOrderCompleted={(orderId) => {
              alert(`Order Placed successfully! Sourcing tracking ID: #${orderId}`);
              setCart([]);
              if (customer) {
                handleSyncCustomerProfile({ cart: [] });
              }
              setActiveTab('customer');
            }}
          />
        )}

        {/* TAB 4: PARTNER ACCOUNT & AUTH PORTAL */}
        {activeTab === 'customer' && (
          <CustomerDashboard
            customer={customer}
            products={products}
            onLogin={(profile, token) => {
              setCustomer(profile);
              setCart(profile.cart || []);
              localStorage.setItem('dsrb_customer_token', token);
              localStorage.setItem('dsrb_customer_profile', JSON.stringify(profile));
            }}
            onLogout={() => {
              setCustomer(null);
              setCart([]);
              localStorage.removeItem('dsrb_customer_token');
              localStorage.removeItem('dsrb_customer_profile');
            }}
            onAddToCart={(prod, qty, vars) => handleUpdateCartQty(prod.id, qty, vars)}
          />
        )}

        {/* TAB 5: LEGAL STATUTORY POLICY PANELS */}
        {activeTab === 'policies' && (
          <div className="max-w-3xl mx-auto py-10 px-4 bg-[#0f172a] border border-[#1e293b] rounded-2.5xl my-8">
            {/* Horizontal subtab selector */}
            <div className="flex border-b border-[#1e293b] mb-6 gap-2">
              {[
                { id: 'privacy', label: 'Privacy Policy' },
                { id: 'terms', label: 'Terms & Conditions' },
                { id: 'refund', label: 'Refund & Returns' }
              ].map((p) => (
                <button
                  key={p.id}
                  onClick={() => setActivePolicySubtab(p.id as any)}
                  className={`py-2 px-3 text-xs font-bold border-b-2 transition-all cursor-pointer ${
                    activePolicySubtab === p.id ? 'border-[#f59e0b] text-[#f59e0b] font-extrabold' : 'border-transparent text-[#94a3b8]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <PoliciesView activeTab={activePolicySubtab} />
          </div>
        )}

        {/* TAB 6: ENTERPRISE CONTROLLER TERMINAL */}
        {activeTab === 'admin' && (
          <AdminPanel
            products={products}
            orders={customer ? [] : []} // App pulls orders from server via token in Admin view!
            onRefreshData={fetchAllData}
            categories={categories}
          />
        )}

      </main>

      {/* 4. STATIC FOOTER LEGAL MATRIX WITH PHONE IN LAYOUT */}
      <footer className="bg-[#0f172a] text-[#94a3b8] text-xs py-10 border-t border-[#1e293b]">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="space-y-3">
            <span className="text-[#f8fafc] font-extrabold block text-sm">DSRB Marketing Trading & Co. Ltd.</span>
            <p className="text-[#94a3b8]/70 text-[11px] leading-relaxed">
              Serving central India hubs with premium wholesale, logistically tracked textiles, retail staples, and organic spices. State validated trade partner in Marwahi.
            </p>
          </div>

          <div className="space-y-2">
            <span className="text-[#f8fafc] font-extrabold block text-sm">Legal Protocols</span>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button onClick={() => { setActiveTab('policies'); setActivePolicySubtab('privacy'); }} className="text-left text-[#94a3b8] hover:text-[#f59e0b] hover:underline transition-all">Privacy guidelines</button>
              <button onClick={() => { setActiveTab('policies'); setActivePolicySubtab('terms'); }} className="text-left text-[#94a3b8] hover:text-[#f59e0b] hover:underline transition-all">Terms parameters</button>
              <button onClick={() => { setActiveTab('policies'); setActivePolicySubtab('refund'); }} className="text-left text-[#94a3b8] hover:text-[#f59e0b] hover:underline transition-all">Returns details</button>
              <button onClick={() => setActiveTab('admin')} className="text-left text-[#94a3b8] hover:text-[#f59e0b] hover:underline transition-all text-[#f59e0b] font-bold">Admin console</button>
            </div>
          </div>

          <div className="space-y-3">
            <span className="text-[#f8fafc] font-extrabold block text-sm">Logistics Desk Contact</span>
            <div className="space-y-1.5 text-[11px]">
              <p className="flex items-center gap-1.5">
                <PhoneCall size={12} className="text-[#f59e0b] shrink-0" />
                <span>+91 93996 27673</span>
              </p>
              <p>📍 Marwahi, Bilaspur Trade Sector, Chhattisgarh - 495115</p>
            </div>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-4 border-t border-[#1e293b] mt-8 pt-6 flex flex-col md:flex-row justify-between items-center text-[11px] text-[#94a3b8]/50 gap-2">
          <span>© 2026 DSRB Marketing Trading & Co. Ltd. All rights reserved. GST Registered: 22AADCDSRB1Z9M4.</span>
          <span>Sourced directly under central agricultural provisions of Bilaspur.</span>
        </div>
      </footer>

      {/* 5. FLOATING DYNAMIC WHATSAPP SUPPORT ACTION */}
      <a
        href="https://wa.me/919399627673"
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-6 right-6 p-4 bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] rounded-full shadow-2xl z-50 transition-all cursor-pointer flex items-center justify-center gap-2 group border border-[#f59e0b]/50"
        title="Connect direct with Marwahi trade desk"
      >
        <MessageCircle size={22} fill="currentColor" />
        <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-300 ease-out text-xs font-black whitespace-nowrap block">
          Chat Trade Desk
        </span>
      </a>

    </div>
  );
}
