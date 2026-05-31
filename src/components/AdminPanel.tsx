/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import {
  Lock, TrendingUp, ShoppingBag, Truck, ClipboardList, Database, Save, RotateCcw, Plus,
  Sparkles, Layers, RefreshCw, Star, BarChart3, AlertCircle, Eye, EyeOff, Trash, CheckCircle2, FileText, ChevronRight, Copy, X
} from 'lucide-react';
import { Product, Order, AuditLog, DashboardStats, CatalogImportResponse, Coupon, Admin } from '../types';

interface AdminPanelProps {
  products: Product[];
  orders: Order[];
  onRefreshData: () => void;
  categories: { id: string; name: string }[];
}

export default function AdminPanel({ products, orders, onRefreshData, categories }: AdminPanelProps) {
  // Login / Auth State
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminToken, setAdminToken] = useState('');
  const [adminUsername, setAdminUsername] = useState('');
  const [adminRole, setAdminRole] = useState('');
  const [loginUser, setLoginUser] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [loginError, setLoginError] = useState('');

  // Primary active tab
  const [activeTab, setActiveTab] = useState<'analytics' | 'publishing' | 'orders' | 'inventory' | 'catalog-import' | 'staff' | 'backups'>('analytics');

  // Analytics, Logs, Backups States
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [backupsList, setBackupsList] = useState<{ filename: string; createdTime: string; sizeKb: number }[]>([]);
  const [staffList, setStaffList] = useState<Admin[]>([]);
  const [couponsList, setCouponsList] = useState<Coupon[]>([]);

  // Product modal controllers
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodDiscountPrice, setProdDiscountPrice] = useState('');
  const [prodSku, setProdSku] = useState('');
  const [prodBarcode, setProdBarcode] = useState('');
  const [prodCategory, setProdCategory] = useState('Premium Groceries & Spices');
  const [prodStock, setProdStock] = useState('100');
  const [prodMinLimit, setProdMinLimit] = useState('10');
  const [prodSpecs, setProdSpecs] = useState(''); // Textarea key: value split lines
  const [prodStatus, setProdStatus] = useState<string>('Draft');
  const [prodImageUrl, setProdImageUrl] = useState('');
  const [productFormError, setProductFormError] = useState('');

  // Sourcing bulk paste state
  const [bulkCsvText, setBulkCsvText] = useState('');
  const [bulkResultMsg, setBulkResultMsg] = useState('');
  
  // Gemini text catalog parsing states
  const [catalogText, setCatalogText] = useState('');
  const [customGeminiPrompt, setCustomGeminiPrompt] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiResultMsg, setAiResultMsg] = useState('');

  // Staff creation
  const [staffName, setStaffName] = useState('');
  const [staffPass, setStaffPass] = useState('');
  const [staffRole, setStaffRole] = useState<'SalesManager' | 'InventoryManager'>('InventoryManager');

  // Coupon creation
  const [couponCode, setCouponCode] = useState('');
  const [couponPercent, setCouponPercent] = useState('15');
  const [couponMinAmount, setCouponMinAmount] = useState('1000');

  // Active Invoice preview drawer
  const [activeInvoiceOrder, setActiveInvoiceOrder] = useState<Order | null>(null);

  // Auto session validation
  useEffect(() => {
    const cachedToken = localStorage.getItem('dsrb_admin_token');
    const cachedUser = localStorage.getItem('dsrb_admin_user');
    const cachedRole = localStorage.getItem('dsrb_admin_role');

    if (cachedToken && cachedUser) {
      setIsAdminLoggedIn(true);
      setAdminToken(cachedToken);
      setAdminUsername(cachedUser);
      setAdminRole(cachedRole || 'SuperAdmin');
      fetchSecondaryData(cachedToken);
    }
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    try {
      const res = await fetch('/api/auth/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: loginUser, password: loginPass })
      });

      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || 'Invalid administrator password combination.');
        return;
      }

      setIsAdminLoggedIn(true);
      setAdminToken(data.token);
      setAdminUsername(data.username);
      setAdminRole(data.role);

      localStorage.setItem('dsrb_admin_token', data.token);
      localStorage.setItem('dsrb_admin_user', data.username);
      localStorage.setItem('dsrb_admin_role', data.role);

      fetchSecondaryData(data.token);
      onRefreshData();
    } catch (e) {
      setLoginError('Sourcing server failed to respond.');
    }
  };

  const handleAdminLogout = () => {
    setIsAdminLoggedIn(false);
    setAdminToken('');
    setAdminUsername('');
    setAdminRole('');
    localStorage.removeItem('dsrb_admin_token');
    localStorage.removeItem('dsrb_admin_user');
    localStorage.removeItem('dsrb_admin_role');
  };

  // Pull operational stats, logs & backups
  const fetchSecondaryData = async (token = adminToken) => {
    if (!token) return;
    try {
      // 1. Fetch Analytics Dash
      const r1 = await fetch('/api/admin/analytics/dashboard', { headers: { Authorization: `Bearer ${token}` } });
      if (r1.ok) {
        const d = await r1.json();
        setStats(d.dashboardStats);
      }
      // 2. Fetch Logs
      const r2 = await fetch('/api/admin/logs', { headers: { Authorization: `Bearer ${token}` } });
      if (r2.ok) {
        const d = await r2.json();
        setAuditLogs(d.logs);
      }
      // 3. Fetch Backups
      const r3 = await fetch('/api/admin/backups', { headers: { Authorization: `Bearer ${token}` } });
      if (r3.ok) {
        const d = await r3.json();
        setBackupsList(d.backups);
      }

      // 4. Fetch Staff lists
      const r4 = await fetch('/api/admin/users', { headers: { Authorization: `Bearer ${token}` } });
      if (r4.ok) {
        const d = await r4.json();
        setStaffList(d.admins);
      }

      // 5. Fetch Coupons
      const r5 = await fetch('/api/admin/coupons', { headers: { Authorization: `Bearer ${token}` } });
      if (r5.ok) {
        const d = await r5.json();
        setCouponsList(d.coupons);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Toggle order shipping index
  const handleUpdateShippingStatus = async (orderId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ shippingStatus: status })
      });
      if (res.ok) {
        onRefreshData();
        fetchSecondaryData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle order settlement indicator
  const handleUpdatePaymentStatus = async (orderId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ paymentStatus: status })
      });
      if (res.ok) {
        onRefreshData();
        fetchSecondaryData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle visible product approval statuses
  const handleUpdateProductStatus = async (prodId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/products/${prodId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        onRefreshData();
        fetchSecondaryData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Create or update a product from modal
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setProductFormError('');

    if (!prodName || !prodPrice || !prodSku || !prodBarcode) {
      setProductFormError('Mandatory product parameters are missing.');
      return;
    }

    const payload: any = {
      name: prodName,
      description: prodDesc,
      price: Number(prodPrice),
      discountedPrice: prodDiscountPrice ? Number(prodDiscountPrice) : undefined,
      sku: prodSku,
      barcode: prodBarcode,
      category: prodCategory,
      stock: Number(prodStock),
      minStockLimit: Number(prodMinLimit),
      status: prodStatus,
      imagePaths: prodImageUrl.trim() ? [prodImageUrl.trim()] : undefined
    };

    // Parse specifications sheet textarea
    if (prodSpecs.trim()) {
      const specsObj: Record<string, string> = {};
      prodSpecs.split('\n').forEach((line) => {
        const parts = line.split(':');
        if (parts.length >= 2) {
          specsObj[parts[0].trim()] = parts.slice(1).join(':').trim();
        }
      });
      payload.specifications = specsObj;
    }

    try {
      const endpoint = editingProduct ? `/api/admin/products/${editingProduct.id}` : '/api/admin/products';
      const method = editingProduct ? 'PUT' : 'POST';

      const res = await fetch(endpoint, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) {
        setProductFormError(data.error || 'Failed to submit product profile values.');
        return;
      }

      setShowProductForm(false);
      setEditingProduct(null);
      resetProductFormFields();
      onRefreshData();
      fetchSecondaryData();
    } catch (e: any) {
      setProductFormError('Error submitting details: ' + e.message);
    }
  };

  // Open product editor values
  const handleOpenEditProduct = (p: Product) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdDesc(p.description);
    setProdPrice(p.price.toString());
    setProdDiscountPrice(p.discountedPrice?.toString() || '');
    setProdSku(p.sku);
    setProdBarcode(p.barcode);
    setProdCategory(p.category);
    setProdStock(p.stock.toString());
    setProdMinLimit(p.minStockLimit.toString());
    setProdStatus(p.status);
    setProdImageUrl(p.imagePaths && p.imagePaths.length > 0 ? p.imagePaths[0] : '');

    let specStr = '';
    if (p.specifications) {
      specStr = Object.entries(p.specifications).map(([k, v]) => `${k}: ${v}`).join('\n');
    }
    setProdSpecs(specStr);
    setShowProductForm(true);
    setProductFormError('');
  };

  const handleDuplicateProduct = async (pId: string) => {
    try {
      const res = await fetch('/api/admin/products/duplicate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ productId: pId })
      });
      if (res.ok) {
        onRefreshData();
        fetchSecondaryData();
        alert('Product duplicated successfully as safe Draft.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteProduct = async (pId: string) => {
    if (!confirm('Are you sure you want to soft-delete this product listing? This action can be restored within recovery drawers.')) return;
    try {
      const res = await fetch(`/api/admin/products/${pId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.ok) {
        onRefreshData();
        fetchSecondaryData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Soft deleted elements restore controller
  const handleRestoreProduct = async (pId: string) => {
    try {
      const res = await fetch(`/api/admin/products/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ productId: pId })
      });
      if (res.ok) {
        onRefreshData();
        fetchSecondaryData();
        alert('Product listing restored successfully back in Draft mode.');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const resetProductFormFields = () => {
    setProdName('');
    setProdDesc('');
    setProdPrice('');
    setProdDiscountPrice('');
    setProdSku('');
    setProdBarcode('');
    setProdCategory('Premium Groceries & Spices');
    setProdStock('100');
    setProdMinLimit('10');
    setProdSpecs('');
    setProdStatus('Draft');
    setProdImageUrl('');
  };

  // Manual fast CSV spreadsheet parser
  const handleProcessBulkCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    setBulkResultMsg('');
    const rows = bulkCsvText.trim().split('\n');
    if (rows.length < 2) {
      setBulkResultMsg('CSV structure should contain a header line and at least one item line.');
      return;
    }

    let successCount = 0;
    try {
      // Loop skipping header
      for (let i = 1; i < rows.length; i++) {
        const cols = rows[i].split(',');
        if (cols.length < 5) continue;

        const payload = {
          name: cols[0]?.trim(),
          description: cols[1]?.trim(),
          price: Number(cols[2]?.trim()) || 299,
          sku: cols[3]?.trim() || 'SKU-BULK-' + Math.floor(Math.random()*10000),
          barcode: cols[4]?.trim() || 'BC-BULK-' + Math.floor(Math.random()*100000000),
          category: cols[5]?.trim() || 'Premium Groceries & Spices',
          stock: Number(cols[6]?.trim()) || 100,
          status: 'Draft' // BULK ITEMS MUST REMAIN SAFE DRAFTS BY DEFAULT
        };

        const res = await fetch('/api/admin/products', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminToken}`
          },
          body: JSON.stringify(payload)
        });
        if (res.ok) successCount++;
      }

      setBulkResultMsg(`Successfully parsed CSV spreadsheet. Added ${successCount} draft products.`);
      setBulkCsvText('');
      onRefreshData();
      fetchSecondaryData();
    } catch (err: any) {
      setBulkResultMsg('Bulk CSV error: ' + err.message);
    }
  };

  // Gemini artificial intelligence document extractor
  const handleGeminiCatalogIngest = async (e: React.FormEvent) => {
    e.preventDefault();
    setAiResultMsg('');
    if (!catalogText.trim()) return;

    setIsAiProcessing(true);
    try {
      const res = await fetch('/api/admin/catalog-import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          catalogText,
          customPrompt: customGeminiPrompt
        })
      });

      const data = await res.json();
      if (res.ok) {
        setAiResultMsg(`Gemini catalog analysis completed! Extracted and created ${data.importedCount} draft products awaiting reviews.`);
        setCatalogText('');
        setCustomGeminiPrompt('');
        onRefreshData();
        fetchSecondaryData();
      } else {
        setAiResultMsg('AI ingestion failed: ' + (data.error || 'Unknown network logic error.'));
      }
    } catch (err: any) {
      setAiResultMsg('Failed to process catalog: ' + err.message);
    } finally {
      setIsAiProcessing(false);
    }
  };

  // Staff Staff Management actions
  const handleCreateStaffUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!staffName || !staffPass) return;
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          username: staffName,
          password: staffPass,
          role: staffRole,
          permissions: ['read', 'write']
        })
      });
      if (res.ok) {
        alert(`Staff User "${staffName}" authorized successfully!`);
        setStaffName('');
        setStaffPass('');
        fetchSecondaryData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to authorize user.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteStaffUser = async (user: string) => {
    if (!confirm(`Are you sure you want to deactivate staff: ${user}?`)) return;
    try {
      const res = await fetch(`/api/admin/users/${user}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.ok) {
        fetchSecondaryData();
      } else {
        const d = await res.json();
        alert(d.error);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Coupon configuration
  const handleAddNewCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode) return;
    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({
          code: couponCode,
          discountPercent: Number(couponPercent),
          minOrderAmount: Number(couponMinAmount),
          expiryDate: '2027-12-31'
        })
      });
      if (res.ok) {
        setCouponCode('');
        fetchSecondaryData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to save coupon.');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    try {
      const res = await fetch(`/api/admin/coupons/${code}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.ok) {
        fetchSecondaryData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Backups actions
  const handleCreateNewBackup = async () => {
    try {
      const res = await fetch('/api/admin/backups', {
        method: 'POST',
        headers: { Authorization: `Bearer ${adminToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        alert(`Snapshot written successfully: ${data.filename}`);
        fetchSecondaryData();
      }
    } catch (e: any) {
      alert('Backup failed: ' + e.message);
    }
  };

  const handleRestoreBackupSelection = async (fname: string) => {
    if (!confirm(`CAUTION: Restoring database snapshot "${fname}" will instantly overwrite all active inventories, audit trails, and orders. Proceed?`)) return;
    try {
      const res = await fetch('/api/admin/backups/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`
        },
        body: JSON.stringify({ filename: fname })
      });
      if (res.ok) {
        alert('Database snapshot loaded successfully! Page values refreshed.');
        onRefreshData();
        fetchSecondaryData();
      } else {
        const err = await res.json();
        alert(err.error);
      }
    } catch (e: any) {
      alert('Restore failed: ' + e.message);
    }
  };

  // Print Dynamic Invoice Simulator
  const triggerPrintSimulation = () => {
    const printContent = document.getElementById('print-invoice-ledger')?.innerHTML;
    const originalContent = document.body.innerHTML;
    if (printContent) {
      const win = window.open('', '', 'height=500,width=800');
      if (win) {
        win.document.write('<html><head><title>DSRB Billing Invoice</title><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/tailwindcss@2.2.19/dist/tailwind.min.css"></head><body>');
        win.document.write('<div class="p-8">');
        win.document.write(printContent);
        win.document.write('</div>');
        win.document.write('</body></html>');
        win.document.close();
        win.print();
      }
    }
  };

  // If NOT logged in, render corporate login card explicitly
  if (!isAdminLoggedIn) {
    return (
      <div className="max-w-md mx-auto py-16 px-4">
        <div className="bg-slate-900 text-white rounded-3xl p-8 shadow-2xl border border-slate-800">
          <div className="text-center mb-8">
            <span className="p-3.5 bg-emerald-500/10 rounded-2xl inline-block text-emerald-400 mb-2">
              <Lock size={28} />
            </span>
            <h2 className="text-xl font-bold">Enterprise Administrator Console</h2>
            <p className="text-slate-400 text-xs mt-1">DSRB Marketing Trading & Co. Ltd. Marwahi</p>
          </div>

          {loginError && (
            <div className="bg-rose-950/50 border border-rose-800/80 text-rose-300 p-3 mb-4 rounded-xl text-xs font-semibold">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Root Identifier</label>
              <input
                type="text"
                required
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                placeholder="Enter root identifier"
                className="w-full text-xs border border-slate-800 bg-slate-950 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Administrative Secret Key</label>
              <input
                type="password"
                required
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder="Enter secret key verification"
                className="w-full text-xs border border-slate-800 bg-slate-950 rounded-xl px-4 py-2.5 text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs transition-all active:scale-95 shadow-md shadow-emerald-600/10 cursor-pointer"
            >
              Authorize Secure Connection
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-slate-800 text-[10px] text-slate-500 text-center leading-relaxed">
            Authorized administrative use only under state distribution provisions of Bilaspur. Session trails are persistently audited.
          </div>
        </div>
      </div>
    );
  }

  // LOGGED IN PORTAL WORKSPACE
  return (
    <div className="max-w-7xl mx-auto py-6 px-4">
      {/* Top Console Admin header */}
      <div className="bg-slate-950 text-white rounded-3xl p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8 border border-slate-800 shadow-xl overflow-hidden relative">
        <div className="absolute right-0 top-0 translate-x-12 -translate-y-12 opacity-5 select-none pointer-events-none">
          <TrendingUp size={300} />
        </div>
        <div>
          <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest leading-loose">
            Enterprise Command Node
          </span>
          <h1 className="text-2xl font-bold tracking-tight mt-1 text-white">DSRB Controller Terminal</h1>
          <p className="text-slate-400 text-xs mt-1">Authorized operator: <strong className="text-slate-200">{adminUsername}</strong> | Role: <span className="text-emerald-300 font-semibold">{adminRole}</span></p>
        </div>
        <button
          onClick={handleAdminLogout}
          className="px-4 py-2 bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold rounded-xl transition-all cursor-pointer"
        >
          Close Session
        </button>
      </div>

      {/* Tabs list menu */}
      <div className="flex border-b border-slate-200 mb-8 overflow-x-auto whitespace-nowrap gap-1 pb-1">
        {[
          { id: 'analytics', label: 'Analytics Panel', icon: BarChart3 },
          { id: 'publishing', label: 'Publishing Center (Mandatory)', icon: Layers },
          { id: 'orders', label: 'Dispatches & Billing Invoice', icon: Truck },
          { id: 'inventory', label: 'Inventory Movements', icon: ClipboardList },
          { id: 'catalog-import', label: 'Bulk AI Catalog Ingest', icon: Sparkles },
          { id: 'staff', label: 'Staff & Coupons', icon: Layers },
          { id: 'backups', label: 'Durable Recovery', icon: Database }
        ].map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-3 px-4 text-xs font-bold transition-all border-b-2 flex items-center gap-2 rounded-t-xl shrink-0 cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#f59e0b] text-[#f59e0b] bg-[#f59e0b]/5 font-black'
                  : 'border-transparent text-[#94a3b8] hover:text-[#f8fafc]'
              }`}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* RENDER ACTIVE TABS CONTROLLERS */}
      <div className="bg-[#0f172a] border border-[#1e293b] rounded-3xl p-6 shadow-xl text-[#f8fafc]">
        
        {/* 1. ANALYTICS PANEL */}
        {activeTab === 'analytics' && (
          <div className="space-y-8">
            {stats ? (
              <div className="space-y-6">
                {/* Five metrics grid displaying revenues & customer counts explicitly in Admin panel */}
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 md:gap-6">
                  <div className="p-5 bg-[#020617] border border-[#1e293b] rounded-2xl shadow-md">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Gross Revenues</span>
                    <p className="text-2xl font-black text-[#f59e0b] mt-1">₹{stats.totalRevenue}</p>
                    <span className="text-[10px] text-[#94a3b8]/70 block mt-1">Settled non-cancelled order tokens</span>
                  </div>
                  
                  <div className="p-5 bg-[#020617] border border-[#1e293b] rounded-2xl shadow-md">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Customer Partners</span>
                    <p className="text-2xl font-black text-[#38bdf8] mt-1">{stats.totalCustomers}</p>
                    <span className="text-[10px] text-[#94a3b8]/70 block mt-1">Registered accounts in database</span>
                  </div>

                  <div className="p-5 bg-[#020617] border border-[#1e293b] rounded-2xl shadow-md">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Total Sourcing Orders</span>
                    <p className="text-2xl font-black text-[#a78bfa] mt-1">{stats.totalOrders}</p>
                    <span className="text-[10px] text-[#94a3b8]/70 block mt-1">Operational checkout logs</span>
                  </div>

                  <div className="p-5 bg-[#020617] border border-[#1e293b] rounded-2xl shadow-md">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Average Basket Value</span>
                    <p className="text-2xl font-black text-[#f8fafc] mt-1">₹{stats.averageOrderValue}</p>
                    <span className="text-[10px] text-[#94a3b8]/70 block mt-1">Average transaction size</span>
                  </div>

                  <div className="p-5 bg-[#020617] border border-[#1e293b] rounded-2xl shadow-md">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Integrated GST Summary</span>
                    <p className="text-2xl font-black text-[#f8fafc] mt-1">₹{stats.gstSummaryCollected}</p>
                    <span className="text-[10px] text-[#94a3b8]/70 block mt-1">Accumulated CGST/SGST tax</span>
                  </div>

                  <div className="p-5 bg-[#020617] border border-[#1e293b] rounded-2xl shadow-md">
                    <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-wider block">Stock Replenishment Alerts</span>
                    <p className={`text-2xl font-black mt-1 ${stats.lowStockCount > 0 ? 'text-rose-500' : 'text-emerald-400'}`}>
                      {stats.lowStockCount}
                    </p>
                    <span className="text-[10px] text-[#94a3b8]/70 block mt-1">Products below safety line</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[#94a3b8] text-xs">Awaiting operational ledger data refresh...</p>
            )}

            {/* Performance Ranking */}
            {stats && stats.topPerformingProducts && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                <div className="border border-[#1e293b] bg-[#020617] rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-[#f8fafc] uppercase tracking-wider flex items-center justify-between">
                    <span>Performance Leaderboard</span>
                    <span className="text-[10px] text-emerald-450 bg-emerald-950/40 border border-emerald-900/30 px-2 py-0.5 rounded-full font-bold">Top Sells</span>
                  </h3>
                  <div className="divide-y divide-[#1e293b]/40">
                    {stats.topPerformingProducts.map((p, ix) => (
                      <div key={ix} className="py-2.5 flex justify-between text-xs">
                        <div>
                          <span className="font-bold text-[#f8fafc] block">{p.name}</span>
                          <span className="text-[#94a3b8] text-[10px]">SKU: {p.sku} | In-store: {p.stock}</span>
                        </div>
                        <div className="text-right font-semibold">
                          <span className="text-[#f59e0b] block font-bold">{p.quantitySold} Sold</span>
                          <span className="text-[#94a3b8] text-[10px]">Total: ₹{p.totalSalesValue}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Low inventory alerts */}
                <div className="border border-[#1e293b] bg-[#020617] rounded-2xl p-5 space-y-4">
                  <h3 className="text-sm font-bold text-[#f8fafc] uppercase tracking-wider flex items-center gap-2">
                    <AlertCircle className="text-amber-500" size={16} />
                    Warehouse low stock warnings
                  </h3>
                  <div className="space-y-4 max-h-[240px] overflow-y-auto pr-1">
                    {stats.lowStockAlertList.length === 0 ? (
                      <p className="text-[#94a3b8] text-xs py-4 text-center">All products warehouse allocations are fully stocked.</p>
                    ) : (
                      stats.lowStockAlertList.map((p, ix) => (
                        <div key={ix} className="bg-amber-950/20 border border-amber-900/30 p-3 rounded-xl flex justify-between items-center text-xs">
                          <div>
                            <span className="font-bold text-[#f8fafc] block">{p.name}</span>
                            <span className="text-[#94a3b8] text-[10px]">SKU: {p.sku}</span>
                          </div>
                          <span className="text-amber-300 font-bold bg-amber-950/40 border border-amber-900/30 px-2.5 py-1 rounded-lg">
                            {p.stock} / min {p.minLimit}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 2. PRODUCT PUBLISHING CENTER */}
        {activeTab === 'publishing' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-white pt-2 pb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Sourcing Publishing & Approvals</h2>
                <p className="text-slate-500 text-xs">MANDATORY RULE: Newly imported or created items remain drafts until approved manually.</p>
              </div>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  resetProductFormFields();
                  setShowProductForm(true);
                }}
                className="p-1 px-3 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl flex items-center gap-2 transition-all cursor-pointer"
              >
                <Plus size={16} />
                Create New Sourcing Entry
              </button>
            </div>

            {/* Product form Modal */}
            {showProductForm && (
              <div className="bg-slate-50 border border-slate-200 p-6 rounded-2xl space-y-4 max-w-2xl">
                <h3 className="text-base font-bold text-slate-900 border-b border-slate-200 pb-2">
                  {editingProduct ? `Edit product listing: #${editingProduct.sku}` : 'Initial Sourcing Form Configuration'}
                </h3>
                {productFormError && <p className="text-xs text-rose-600 font-bold bg-rose-50 p-2 rounded">{productFormError}</p>}
                
                <form onSubmit={handleSaveProduct} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Product Title</label>
                    <input type="text" required value={prodName} onChange={e=>setProdName(e.target.value)} placeholder="e.g. Lakadong Turmeric premium" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Wholesale Category</label>
                    <select value={prodCategory} onChange={e=>setProdCategory(e.target.value)} className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-700">
                      {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Descriptions</label>
                    <textarea value={prodDesc} onChange={e=>setProdDesc(e.target.value)} rows={3} placeholder="Provide regional properties content..." className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900"></textarea>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Standard Price (₹)</label>
                    <input type="number" required value={prodPrice} onChange={e=>setProdPrice(e.target.value)} placeholder="0" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Offer Discount Discount (₹ - Optional)</label>
                    <input type="number" value={prodDiscountPrice} onChange={e=>setProdDiscountPrice(e.target.value)} placeholder="0" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Inventory Stock Code SKU</label>
                    <input type="text" required value={prodSku} onChange={e=>setProdSku(e.target.value)} placeholder="e.g. DSRB-AGR-003" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">EAN/Barcode</label>
                    <input type="text" required value={prodBarcode} onChange={e=>setProdBarcode(e.target.value)} placeholder="8901234567" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" />
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Initial stock level</label>
                    <input type="number" value={prodStock} onChange={e=>setProdStock(e.target.value)} className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Safety Limit Minimum</label>
                    <input type="number" value={prodMinLimit} onChange={e=>setProdMinLimit(e.target.value)} className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Specifications (Format : Key : Value per line)</label>
                    <textarea value={prodSpecs} onChange={e=>setProdSpecs(e.target.value)} rows={3} placeholder="Curcumin: 6%&#10;Packaging: airtight" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900 font-mono"></textarea>
                  </div>

                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Publishing status state</label>
                    <select value={prodStatus} onChange={e=>setProdStatus(e.target.value)} className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-700 font-bold">
                      <option value="Draft">Draft</option>
                      <option value="Pending Review">Pending Review</option>
                      <option value="Published">Published</option>
                      <option value="Out of Stock">Out of Stock</option>
                      <option value="Hidden">Hidden</option>
                      <option value="Archived">Archived</option>
                    </select>
                  </div>

                  <div className="md:col-span-2 border-t border-slate-200 pt-3 mt-1">
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Product Display Image URL</label>
                    <div className="flex gap-2">
                      <input 
                        type="url" 
                        value={prodImageUrl} 
                        onChange={e=>setProdImageUrl(e.target.value)} 
                        placeholder="e.g. https://images.unsplash.com/... or paste any web link" 
                        className="flex-1 border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-900" 
                      />
                      {prodImageUrl && (
                        <div className="relative w-10 h-10 border border-slate-200 rounded-lg overflow-hidden flex-shrink-0 bg-slate-100">
                          <img src={prodImageUrl} alt="Preview" className="w-full h-full object-cover" />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-2 flex gap-2 pt-2">
                    <button type="submit" className="flex-1 py-2 bg-emerald-600 text-slate-950 font-bold rounded-lg cursor-pointer">
                      Save / Commit entry
                    </button>
                    <button type="button" onClick={() => setShowProductForm(false)} className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg cursor-pointer">
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Products directory matrix */}
            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="p-4">SKU / Item Name</th>
                    <th className="p-4">Category</th>
                    <th className="p-4">Billed cost</th>
                    <th className="p-4">Sourcing status</th>
                    <th className="p-4">Remaining stock</th>
                    <th className="p-4 text-center">Operation / Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {products.map((p) => (
                    <tr key={p.id} className={`hover:bg-slate-50/50 transition-colors ${p.deleted ? 'bg-slate-100 line-through opacity-50' : ''}`}>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <img src={p.imagePaths[0]} alt="" className="w-10 h-10 object-cover rounded-lg bg-slate-100 flex-shrink-0" />
                          <div>
                            <span className="font-bold text-slate-950 block">{p.name}</span>
                            <span className="font-mono text-[10px] text-slate-400 block">SKU: {p.sku} | BC: {p.barcode}</span>
                          </div>
                        </div>
                      </td>
                      <td className="p-4 font-medium text-slate-600">{p.category}</td>
                      <td className="p-4">
                        <span className="font-bold text-slate-950 block">₹{p.discountedPrice || p.price}</span>
                        {p.discountedPrice && <span className="text-[10px] text-red-600 font-bold">Disc ₹{p.price - p.discountedPrice} active</span>}
                      </td>
                      <td className="p-4">
                        <select
                          value={p.status}
                          onChange={(e) => handleUpdateProductStatus(p.id, e.target.value)}
                          disabled={p.deleted}
                          className={`font-semibold text-[10px] rounded-full px-2 py-0.5 border cursor-pointer ${
                            p.status === 'Published'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : p.status === 'Draft'
                                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                : 'bg-slate-100 text-slate-600 border-slate-300'
                          }`}
                        >
                          <option value="Draft">Draft</option>
                          <option value="Pending Review">Pending Review</option>
                          <option value="Published">Published</option>
                          <option value="Out of Stock">Out of Stock</option>
                          <option value="Hidden">Hidden</option>
                          <option value="Archived">Archived</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <span className={`font-semibold ${p.stock <= p.minStockLimit ? 'text-red-600 font-bold' : 'text-slate-800'}`}>
                          {p.stock} units
                        </span>
                        {p.stock <= p.minStockLimit && <span className="text-[9px] text-red-500 block">Restock warn</span>}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex justify-center gap-1.5">
                          {!p.deleted ? (
                            <>
                              <button onClick={() => handleOpenEditProduct(p)} className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg cursor-pointer" title="Edit Properties"><Plus size={12} /></button>
                              <button onClick={() => handleDuplicateProduct(p.id)} className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg cursor-pointer" title="Duplicate as Draft"><Copy size={12} /></button>
                              <button onClick={() => handleDeleteProduct(p.id)} className="p-1.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-lg cursor-pointer" title="Soft Delete"><Trash size={12} /></button>
                            </>
                          ) : (
                            <button onClick={() => handleRestoreProduct(p.id)} className="p-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[10px] font-bold rounded px-2 cursor-pointer">Restore</button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* 3. DISPATCHES AND BILLING INVOICE */}
        {activeTab === 'orders' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Distribution Dispatches & Invoice Generation</h2>
              <p className="text-slate-500 text-xs text-indigo-600">Review, update delivery pipelines, and instantly render legal GST audited billing invoices.</p>
            </div>

            <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
              <table className="w-full text-xs text-left border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="p-4">Invoice No</th>
                    <th className="p-4">Consignee Recipient</th>
                    <th className="p-4">Payment</th>
                    <th className="p-4">Shipping Status</th>
                    <th className="p-4">Allocated Value</th>
                    <th className="p-4 text-right">Invoice Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50/50">
                      <td className="p-4 font-bold text-slate-950 font-mono">#{o.id}</td>
                      <td className="p-4">
                        <span className="font-bold text-slate-900 block">{o.customerName}</span>
                        <span className="text-slate-400 text-[10px] block">{o.customerPhone} | {o.address.city}</span>
                      </td>
                      <td className="p-4">
                        <select
                          value={o.paymentStatus}
                          onChange={(e) => handleUpdatePaymentStatus(o.id, e.target.value)}
                          className="font-bold text-[10px] rounded border bg-white px-2 py-1 text-slate-700 cursor-pointer"
                        >
                          <option value="Pending">Pending</option>
                          <option value="Completed">Completed</option>
                          <option value="Failed">Failed</option>
                          <option value="Refunded">Refunded</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <select
                          value={o.shippingStatus}
                          onChange={(e) => handleUpdateShippingStatus(o.id, e.target.value)}
                          className="font-bold text-[10px] rounded border bg-white px-2 py-1 text-slate-700 cursor-pointer"
                        >
                          <option value="Placed">Placed</option>
                          <option value="Processing">Processing</option>
                          <option value="Shipped">Shipped</option>
                          <option value="Out for Delivery">Out for Delivery</option>
                          <option value="Delivered">Delivered</option>
                          <option value="Returned">Returned</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="p-4">
                        <span className="font-bold block">₹{o.totalAmount}</span>
                        <span className="text-[10px] text-slate-400 block font-semibold">18% GST: ₹{o.gstAmount}</span>
                      </td>
                      <td className="p-4 text-right">
                        <button
                          onClick={() => setActiveInvoiceOrder(o)}
                          className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-bold rounded-xl transition-all inline-flex items-center gap-1 cursor-pointer"
                        >
                          <FileText size={12} />
                          Render GST Bill
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* In-drawer Invoice preview model */}
            {activeInvoiceOrder && (
              <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
                <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[85vh] overflow-y-auto p-6 md:p-8 shadow-2xl relative border border-slate-100">
                  <button
                    onClick={() => setActiveInvoiceOrder(null)}
                    className="absolute top-4 right-4 p-2 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-full cursor-pointer"
                  >
                    <X size={16} />
                  </button>

                  <div className="flex justify-between items-center border-b border-slate-200 pb-4 mb-4">
                    <h3 className="text-base font-bold text-slate-900">Legal Corporate Receipt</h3>
                    <button
                      onClick={triggerPrintSimulation}
                      className="px-3 py-1.5 bg-slate-950 hover:bg-black text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                    >
                      Print Invoice
                    </button>
                  </div>

                  {/* Printable Zone */}
                  <div id="print-invoice-ledger" className="text-slate-800 text-xs leading-relaxed space-y-6">
                    {/* Header */}
                    <div className="flex justify-between items-start">
                      <div>
                        <h1 className="text-base font-black text-slate-950">DSRB Marketing Trading & Co. Ltd.</h1>
                        <span className="text-[10px] text-slate-500 block">Wholesale, Distribution & Retail Sourcing</span>
                        <span className="text-[10px] text-slate-500 block">Marwahi, Chhattisgarh, India | Phone: +91 93996 27673</span>
                        <span className="text-[10px] text-slate-500 block">GSTIN Register code: 22AADCDSRB1Z9M4</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-950 block uppercase text-[10px] tracking-wider text-emerald-800">Tax Invoice</span>
                        <span className="font-mono font-bold block">No: #{activeInvoiceOrder.id}</span>
                        <span className="text-[10px] block">Receipt Date: {new Date(activeInvoiceOrder.createdAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Bill To */}
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 grid grid-cols-2 gap-4">
                      <div>
                        <span className="font-bold text-slate-400 text-[9px] uppercase tracking-wider block">Consignor / Sender</span>
                        <span className="font-bold text-slate-900 mt-1 block">DSRB Marwahi Logistics Zone</span>
                        <span className="text-slate-500 text-[11px] block mt-0.5">Marwahi, Pincode 495115, Chhattisgarh</span>
                      </div>
                      <div>
                        <span className="font-bold text-slate-400 text-[9px] uppercase tracking-wider block">Consignee / Recipient</span>
                        <span className="font-bold text-slate-900 mt-1 block">{activeInvoiceOrder.customerName}</span>
                        <span className="text-slate-500 text-[11px] block mt-0.5">{activeInvoiceOrder.address.street}, {activeInvoiceOrder.address.city}, {activeInvoiceOrder.address.state} - {activeInvoiceOrder.address.pincode}</span>
                        <span className="text-slate-500 text-[11px] block">Tel: {activeInvoiceOrder.customerPhone}</span>
                      </div>
                    </div>

                    {/* Table items */}
                    <table className="w-full text-xs text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-950 text-white font-bold uppercase text-[9px]">
                          <th className="p-2 border border-slate-200">Sourcing description</th>
                          <th className="p-2 border border-slate-200 text-center">Qty</th>
                          <th className="p-2 border border-slate-200 text-right">Standard Cost</th>
                          <th className="p-2 border border-slate-200 text-right">Sub-total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeInvoiceOrder.items.map((it, idx) => (
                          <tr key={idx}>
                            <td className="p-2 border border-slate-200 font-bold">{it.name} <span className="font-mono text-[9px] text-slate-400 whitespace-nowrap">({it.sku})</span></td>
                            <td className="p-2 border border-slate-200 text-center font-semibold">{it.quantity}</td>
                            <td className="p-2 border border-slate-200 text-right font-medium">₹{it.price}</td>
                            <td className="p-2 border border-slate-200 text-right font-bold">₹{it.price * it.quantity}</td>
                          </tr>
                        ))}
                        {/* Summary breakouts */}
                        <tr className="font-bold">
                          <td colSpan={2} className="border-0"></td>
                          <td className="p-2 border border-slate-200 bg-slate-50 text-right text-slate-500">Sub-Total:</td>
                          <td className="p-2 border border-slate-200 text-right font-bold">₹{activeInvoiceOrder.totalAmount}</td>
                        </tr>
                        {/* Statutory GST parameters split detail */}
                        <tr className="font-semibold text-slate-500">
                          <td colSpan={2} className="border-0"></td>
                          <td className="p-2 border border-slate-200 bg-slate-50 text-right">Calculated CGST (9%):</td>
                          <td className="p-2 border border-slate-200 text-right text-slate-700">₹{Math.round(activeInvoiceOrder.gstAmount / 2 * 100) / 100}</td>
                        </tr>
                        <tr className="font-semibold text-slate-500">
                          <td colSpan={2} className="border-0"></td>
                          <td className="p-2 border border-slate-200 bg-slate-50 text-right">Calculated SGST (9%):</td>
                          <td className="p-2 border border-slate-200 text-right text-slate-700">₹{Math.round(activeInvoiceOrder.gstAmount / 2 * 100) / 100}</td>
                        </tr>
                        <tr className="font-bold text-slate-950 text-base">
                          <td colSpan={2} className="border-0"></td>
                          <td className="p-2 border border-slate-300 bg-indigo-50 text-right">Invoice Total:</td>
                          <td className="p-2 border border-slate-300 bg-indigo-50 text-right font-black">₹{activeInvoiceOrder.totalAmount}</td>
                        </tr>
                      </tbody>
                    </table>

                    <div className="pt-6 border-t border-slate-200 border-dashed text-center text-slate-400 text-[10px] leading-relaxed">
                      Generated via DSRB Enterprise Online dispatch node in Chhattisgarh state. Settleable under statutory trade provisions.
                    </div>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {/* 4. INVENTORY MOVEMENTS */}
        {activeTab === 'inventory' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Real-Time Inventory Stock Operations</h2>
              <p className="text-slate-500 text-xs">A comprehensive audit ledger logging structural stock movements triggered by customer allocations or admin handlings.</p>
            </div>

            {/* Visual cards showing quick stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {products.slice(0, 3).map((p) => (
                <div key={p.id} className="border border-slate-200 p-4 rounded-2xl flex items-center justify-between">
                  <div>
                    <span className="font-bold text-slate-950 block">{p.name}</span>
                    <span className="font-mono text-[10px] text-slate-400">SKU: {p.sku}</span>
                  </div>
                  <div className="text-right">
                    <span className={`text-base font-bold block ${p.stock <= p.minStockLimit ? 'text-red-600' : 'text-emerald-700'}`}>{p.stock}</span>
                    <span className="text-[9px] text-slate-400 block uppercase font-semibold">Allocated</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Audit Logs */}
            <div className="space-y-3">
              <span className="text-[10px] font-bold text-slate-600 uppercase block tracking-wider">Stock transaction history trails (DSRB Core):</span>
              <div className="bg-slate-950 text-slate-300 rounded-3xl p-5 border border-slate-800 font-mono text-[10px] max-h-96 overflow-y-auto space-y-2">
                {auditLogs.filter(log => log.action.includes('PRODUCT_') || log.action === 'SEED_ADMIN' || log.action === 'SEED_PRODUCTS').map((log) => (
                  <div key={log.id} className="border-b border-slate-800/80 pb-2 flex justify-between gap-4 h-auto">
                    <div>
                      <span className="text-emerald-400 font-bold block">[{log.action}]</span>
                      <p className="text-slate-300 mt-0.5 whitespace-pre-wrap leading-relaxed">{log.details}</p>
                    </div>
                    <div className="text-slate-500 text-right min-w-max">
                      <span className="text-slate-400 font-bold block">{log.username}</span>
                      <span className="block mt-0.5 text-[9px]">{new Date(log.timestamp).toLocaleTimeString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* 5. BULK AI CATALOG INGEST */}
        {activeTab === 'catalog-import' && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="text-emerald-600" />
                Automatic Product Creation from Catalogs
              </h2>
              <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                Provide arbitrary catalog brochure texts, lists, or pasted values. We utilize the server-side <strong className="text-slate-900">Gemini-3.5-Flash SDK</strong> to analyze parameters (naming, prices, SKU, classifications) and automatically draft proposal stock entries awaiting manual administrator authorization.
              </p>
            </div>

            {aiResultMsg && (
              <div className="bg-indigo-50 border border-indigo-250 p-4 rounded-xl text-indigo-800 text-xs font-semibold">
                {aiResultMsg}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Text Input Box */}
              <form onSubmit={handleGeminiCatalogIngest} className="space-y-4 text-xs">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Pasted Catalogue Text</label>
                  <textarea
                    rows={8}
                    required
                    value={catalogText}
                    onChange={(e) => setCatalogText(e.target.value)}
                    placeholder="e.g. Item: Chhattisgarh Sona Masoori Rice - Long aromatic grains direct from Raipur farm networks. Wholesales bulk rate ₹950 per sack of 20kg. Curcumin ranges etc."
                    className="w-full border border-slate-200 bg-slate-50/50 rounded-2xl px-4 py-3 focus:ring-2 focus:ring-emerald-500/15 focus:outline-none"
                  ></textarea>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Ingestion Directives (Optional)</label>
                  <input
                    type="text"
                    value={customGeminiPrompt}
                    onChange={(e) => setCustomGeminiPrompt(e.target.value)}
                    placeholder="e.g. Mark category as Premium Groceries, auto stock: 350 bags"
                    className="w-full border border-slate-200 bg-slate-50/50 rounded-xl px-4 py-2"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isAiProcessing}
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-slate-950 font-bold rounded-xl text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {isAiProcessing ? (
                    <>
                      <RefreshCw className="animate-spin" size={14} />
                      Gemini Extracting Products...
                    </>
                  ) : (
                    <>
                      <Sparkles size={14} />
                      Run Automatic Ingestion
                    </>
                  )}
                </button>
              </form>

              {/* Classic Raw CSV block */}
              <div className="space-y-4">
                <span className="text-[10px] font-bold text-slate-600 uppercase block tracking-wider">Fast Manual Spreadsheet Ingest (CSV Parser):</span>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Prefer direct comma-separated matrices? Import legacy Excel rows in the format below. Added items will stay safely unapproved as Drafts.
                </p>
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-2xl">
                  <span className="text-[9px] font-mono text-slate-400 block mb-2">CSV Template format: Name, Description, Price, SKU, Barcode, Category, Stock</span>
                  <form onSubmit={handleProcessBulkCsv} className="space-y-4 text-xs">
                    <textarea
                      rows={4}
                      value={bulkCsvText}
                      onChange={(e) => setBulkCsvText(e.target.value)}
                      placeholder="Name,Description,Price,SKU,Barcode,Category,Stock&#10;Raipur Chana,Traditional Bengal Chana,110,CG-CH-33,8920192001,Premium Groceries & Spices,800"
                      className="w-full border border-slate-200 bg-white rounded-xl p-3 font-mono text-[10px] focus:outline-none"
                    ></textarea>
                    <button
                      type="submit"
                      className="w-full py-2 bg-slate-900 hover:bg-black text-white rounded-xl text-[11px] font-bold cursor-pointer"
                    >
                      Process CSV rows
                    </button>
                  </form>
                  {bulkResultMsg && <p className="text-xs text-indigo-700 font-bold mt-2">{bulkResultMsg}</p>}
                </div>
              </div>

            </div>
          </div>
        )}

        {/* 6. STAFF AND COUPONS CONFIG */}
        {activeTab === 'staff' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-xs">
            
            {/* Create Staff */}
            <div className="space-y-4 border border-slate-150 p-5 rounded-2xl bg-slate-50/50">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
                <span>Manage Staff Administrators</span>
                <span className="text-[10px] bg-slate-900 text-white px-2 py-0.5 rounded-full">RBAC Controls</span>
              </h3>
              
              <ul className="divide-y divide-slate-100 mb-4 bg-white p-3 rounded-xl border border-slate-100">
                {staffList.map((a, i) => (
                  <li key={i} className="py-2 flex justify-between items-center">
                    <div>
                      <span className="font-bold text-slate-800">{a.username}</span>
                      <span className="text-slate-400 text-[10px] block">Role: {a.role}</span>
                    </div>
                    {a.username !== 'Checeduser' && (
                      <button
                        onClick={() => handleDeleteStaffUser(a.username)}
                        className="text-red-500 hover:underline"
                      >
                        Deactivate
                      </button>
                    )}
                  </li>
                ))}
              </ul>

              <form onSubmit={handleCreateStaffUser} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Username</label>
                  <input type="text" required value={staffName} onChange={e=>setStaffName(e.target.value)} placeholder="e.g. arun_inventory" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-950 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Password</label>
                  <input type="password" required value={staffPass} onChange={e=>setStaffPass(e.target.value)} placeholder="Secret password" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-950 focus:outline-none" />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Designated Role</label>
                  <select value={staffRole} onChange={e => setStaffRole(e.target.value as any)} className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-750">
                    <option value="InventoryManager">Inventory Manager (Stock movements only)</option>
                    <option value="SalesManager">Sales Manager (Dispatch reviews only)</option>
                  </select>
                </div>
                <button type="submit" className="w-full py-2 bg-slate-950 hover:bg-black text-white rounded-lg font-bold">
                  Authorize User Account
                </button>
              </form>
            </div>

            {/* Coupons Sourcing list */}
            <div className="space-y-4 border border-slate-150 p-5 rounded-2xl bg-slate-50/50">
              <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider flex items-center justify-between">
                <span>Active Store Coupons</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full font-bold">Promo Codes</span>
              </h3>

              <div className="grid grid-cols-1 gap-2 mb-4">
                {couponsList.map((c) => (
                  <div key={c.code} className="bg-white border border-slate-100 rounded-xl p-3 flex justify-between items-center hover:border-emerald-500 group transition-all">
                    <div>
                      <span className="font-bold text-emerald-800 block">{c.code}</span>
                      <span className="text-[10px] text-slate-500 block">Deduction: -{c.discountPercent}% (Offer limit: ₹{c.maxDiscount} max / ₹{c.minOrderAmount} min order)</span>
                    </div>
                    <button
                      onClick={() => handleDeleteCoupon(c.code)}
                      className="text-red-500 hover:underline"
                    >
                      Delete
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={handleAddNewCoupon} className="space-y-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Coupon code name (uppercase)</label>
                  <input type="text" required value={couponCode} onChange={e=>setCouponCode(e.target.value)} placeholder="e.g. BILASPUR30" className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-950 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Percent discount (%)</label>
                    <input type="number" value={couponPercent} onChange={e=>setCouponPercent(e.target.value)} className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-950 focus:outline-none" />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Minimum order limit (₹)</label>
                    <input type="number" value={couponMinAmount} onChange={e=>setCouponMinAmount(e.target.value)} className="w-full border border-slate-200 bg-white rounded-lg px-3 py-2 text-slate-950 focus:outline-none" />
                  </div>
                </div>
                <button type="submit" className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-slate-950 font-bold rounded-lg">
                  Submit coupon key
                </button>
              </form>
            </div>

          </div>
        )}

        {/* 7. DURABLE DATA RECOVERY */}
        {activeTab === 'backups' && (
          <div className="space-y-6 text-xs text-slate-700">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Database className="text-emerald-600" />
                Permanent Data Backups & Disaster Restoration Hub
              </h2>
              <p className="text-slate-500 text-xs mt-1 leading-relaxed">
                Adhering strictly to enterprise storage policies, no transaction log or catalog entry is automatically discarded or deleted. We supply a full-scope backup vault enabling administrators to take daily snapshots of active database registries and restore any prior snapshot state in a single click.
              </p>
            </div>

            <div className="p-4 bg-amber-50 border border-amber-250 rounded-2xl flex gap-3 text-amber-800">
              <AlertCircle size={18} className="flex-shrink-0 mt-0.5" />
              <div className="space-y-1">
                <span className="font-bold block">Cautionary restoring notice</span>
                <p className="text-[10px] leading-relaxed text-amber-700">
                  Restoring previous states will overwrite all newly registered customers, order dispatches, and warehouse stocks with the exact configurations of the historical snapshot date. Prior daily operational audits will be preserved.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-4">
              {/* Backups List */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-slate-800 uppercase block tracking-wider">Available written snapshots</span>
                  <button
                    onClick={handleCreateNewBackup}
                    className="p-1 px-3 bg-emerald-600 hover:bg-emerald-700 text-slate-950 font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save size={14} />
                    Commit New Backup
                  </button>
                </div>

                <div className="space-y-2.5">
                  {backupsList.length === 0 ? (
                    <p className="text-slate-400 text-xs py-4 text-center">No database written snapshots generated. Commit one to activate recovery drawers.</p>
                  ) : (
                    backupsList.map((bk, i) => (
                      <div key={i} className="bg-slate-50 border border-slate-200 p-4 rounded-2xl flex justify-between items-center hover:border-indigo-600 group transition-all">
                        <div>
                          <span className="font-mono font-bold text-slate-900 block truncate max-w-xs">{bk.filename}</span>
                          <span className="text-slate-400 text-[10px] block mt-0.5">Written on: {new Date(bk.createdTime).toLocaleString()} | Sizing: {bk.sizeKb} KB</span>
                        </div>
                        <button
                          onClick={() => handleRestoreBackupSelection(bk.filename)}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl flex items-center gap-1 cursor-pointer select-none"
                        >
                          <RotateCcw size={12} />
                          Restore Snapshot
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Audit history */}
              <div className="space-y-4">
                <span className="font-bold text-slate-800 uppercase block tracking-wider">Global System audit trails (Recent logs)</span>
                <div className="bg-slate-900 rounded-3xl p-5 text-slate-300 font-mono text-[9px] max-h-[20rem] overflow-y-auto space-y-2 border border-slate-800 shadow-xs">
                  {auditLogs.slice(0, 40).map((log) => (
                    <div key={log.id} className="border-b border-slate-800/80 pb-2 last:border-0 last:pb-0">
                      <div className="flex justify-between font-bold text-slate-400 text-[8px] uppercase tracking-wider mb-0.5">
                        <span className="text-emerald-400">[{log.action}]</span>
                        <span>{log.username} | {new Date(log.timestamp).toLocaleTimeString()}</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">{log.details}</p>
                    </div>
                  ))}
                </div>
              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
}
