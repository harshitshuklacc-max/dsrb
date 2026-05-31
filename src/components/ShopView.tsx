/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Search, Filter, Sparkles, Heart, ShoppingBag, X, Check, Star, MessageSquare } from 'lucide-react';
import { Category, Product, Customer } from '../types';

interface ShopViewProps {
  products: Product[];
  categories: Category[];
  customer: Customer | null | any;
  onSyncProfile: (updates: Partial<any>) => void;
  onAddToCart: (prod: Product, quantity: number, variants?: Record<string, string>) => void;
  selectedProductId: string | null;
  onClearSelectedProduct: () => void;
  onSelectProduct: (productId: string) => void;
}

export default function ShopView({
  products,
  categories,
  customer,
  onSyncProfile,
  onAddToCart,
  selectedProductId,
  onClearSelectedProduct,
  onSelectProduct
}: ShopViewProps) {
  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [priceRange, setPriceRange] = useState<number>(10000);
  const [onlyInStock, setOnlyInStock] = useState(false);

  // Detail Modal configuration
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [variantSelections, setVariantSelections] = useState<Record<string, string>>({});
  const [purchaseQuantity, setPurchaseQuantity] = useState(1);

  // Filter computations
  const filteredProducts = products.filter((prod) => {
    const matchesSearch =
      prod.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prod.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      prod.sku.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = selectedCategory === 'All' || prod.category === selectedCategory;
    
    const activePrice = prod.discountedPrice || prod.price;
    const matchesPrice = activePrice <= priceRange;

    const matchesStock = !onlyInStock || (prod.stock > 0 && prod.status !== 'Out of Stock');

    return matchesSearch && matchesCategory && matchesPrice && matchesStock;
  });

  // Open product view details
  const activeProduct = products.find((p) => p.id === selectedProductId);

  const handleOpenProduct = (pId: string) => {
    onSelectProduct(pId);
    setActiveImageIdx(0);
    setVariantSelections({});
    setPurchaseQuantity(1);
    
    // Auto preset variants
    const target = products.find(p => p.id === pId);
    if (target && target.variants) {
      const initial: Record<string, string> = {};
      target.variants.forEach((v) => {
        if (v.options && v.options.length > 0) {
          initial[v.name] = v.options[0];
        }
      });
      setVariantSelections(initial);
    }
  };

  // Toggle wishlist item
  const handleToggleWishlist = async (prodId: string) => {
    if (!customer) {
      alert('Please sign in to your customer portal to save items to your wishlist.');
      return;
    }
    const token = localStorage.getItem('dsrb_customer_token');
    const activeWishlist = Array.isArray(customer.wishlist) ? [...customer.wishlist] : [];
    
    const inWish = activeWishlist.includes(prodId);
    const updated = inWish 
      ? activeWishlist.filter(id => id !== prodId)
      : [...activeWishlist, prodId];

    try {
      const res = await fetch('/api/customer/profile/sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ wishlist: updated })
      });
      if (res.ok) {
        const data = await res.json();
        onSyncProfile({ wishlist: data.customer.wishlist });
        localStorage.setItem('dsrb_customer_profile', JSON.stringify(data.customer));
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Related products (same category)
  const relatedList = activeProduct
    ? products.filter((p) => p.category === activeProduct.category && p.id !== activeProduct.id).slice(0, 3)
    : [];

  // Frequently Bought Together combo calculation
  const frequentlyBought = activeProduct
    ? products.find((p) => p.category === activeProduct.category && p.id !== activeProduct.id)
    : null;

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 text-[#f8fafc]">
      {/* Search and Filters Hub */}
      <div className="bg-[#0f172a] border border-[#1e293b] rounded-2.5xl p-6 mb-8 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          {/* Base query */}
          <div className="relative md:col-span-2">
            <Search className="absolute left-3.5 top-3.5 text-[#94a3b8]" size={16} />
            <input
              type="text"
              placeholder="Search spices, agricultural materials, textiles..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full text-xs pl-10 pr-4 py-3 bg-[#020617] border border-[#1e293b] rounded-xl focus:outline-none focus:ring-1 focus:ring-[#f59e0b] text-[#f8fafc]"
            />
          </div>

          {/* Categorized filter selection */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full text-xs bg-[#020617] border border-[#1e293b] rounded-xl px-4 py-3 text-[#f8fafc] outline-none focus:ring-1 focus:ring-[#f59e0b]"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name} className="bg-[#0f172a]">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Sizing toggle options */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[#94a3b8]">
              <input
                type="checkbox"
                checked={onlyInStock}
                onChange={(e) => setOnlyInStock(e.target.checked)}
                className="w-4 h-4 text-[#f59e0b] border-[#1e293b] rounded focus:ring-0 accent-[#f59e0b]"
              />
              Only In Stock
            </label>
          </div>
        </div>

        {/* Price slider */}
        <div className="mt-4 pt-4 border-t border-[#1e293b] flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex-1 max-w-sm w-full">
            <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Max Price: ₹{priceRange}</label>
            <input
              type="range"
              min="50"
              max="10000"
              step="50"
              value={priceRange}
              onChange={(e) => setPriceRange(Number(e.target.value))}
              className="w-full h-1 bg-[#1e293b] rounded-lg appearance-none cursor-pointer accent-[#f59e0b]"
            />
          </div>
          <span className="text-[11px] text-[#94a3b8] font-bold">
            Showing {filteredProducts.length} of {products.filter(p => p.status === 'Published').length} published materials
          </span>
        </div>
      </div>

      {/* Products showcase grid */}
      {filteredProducts.length === 0 ? (
        <div className="bg-[#0f172a] border border-[#1e293b] rounded-2xl p-12 text-center text-[#94a3b8] max-w-sm mx-auto shadow-xl">
          <p className="font-bold text-sm text-[#f8fafc]">No Matching Sourcing Items</p>
          <p className="text-xs mt-1">Refine your active filters or clear search bounds.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {filteredProducts.map((prod) => {
            const hasDiscount = prod.discountedPrice !== undefined;
            const inWish = customer?.wishlist?.includes(prod.id);
            const isOutOfStock = prod.stock <= 0 || prod.status === 'Out of Stock';

            return (
              <div
                key={prod.id}
                className="bg-[#0f172a] border border-[#1e293b] rounded-2xl shadow-md hover:shadow-2xl hover:border-[#f59e0b]/40 hover:-translate-y-1 transition-all overflow-hidden flex flex-col group relative"
              >
                {/* Wishlist floating toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleWishlist(prod.id)}
                  className={`absolute top-3 right-3 p-2 rounded-full border shadow-sm cursor-pointer z-10 transition-all ${
                    inWish
                      ? 'bg-rose-950/40 border-rose-950 text-rose-500'
                      : 'bg-[#020617]/80 backdrop-blur-xs border-[#1e293b] text-[#94a3b8] hover:text-rose-500'
                  }`}
                >
                  <Heart size={14} fill={inWish ? 'currentColor' : 'none'} />
                </button>

                {/* Thumbnail */}
                <div onClick={() => handleOpenProduct(prod.id)} className="cursor-pointer relative overflow-hidden bg-[#020617] pt-[100%] border-b border-[#1e293b]/30">
                  <img
                    src={prod.imagePaths[0]}
                    alt={prod.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-all duration-300"
                  />
                  {/* Badge */}
                  {hasDiscount && (
                    <span className="absolute left-3 top-3 bg-red-650 text-white font-bold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider">
                      Promo Offer
                    </span>
                  )}
                  {isOutOfStock && (
                    <span className="absolute inset-x-0 bottom-0 py-1 bg-black/60 backdrop-blur-xs text-white text-center font-bold text-[10px] uppercase">
                      Stock Empty
                    </span>
                  )}
                </div>

                {/* Text attributes */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-bold text-[#94a3b8] block uppercase tracking-wider">{prod.category}</span>
                    <h3
                      onClick={() => handleOpenProduct(prod.id)}
                      className="text-[#f8fafc] font-bold text-sm tracking-tight hover:text-[#f59e0b] cursor-pointer mt-1 line-clamp-2 leading-tight transition-colors"
                    >
                      {prod.name}
                    </h3>
                    <p className="text-[#94a3b8] text-xs mt-1.5 line-clamp-2 leading-relaxed">{prod.description}</p>
                    <span className="text-[10px] font-mono text-[#94a3b8]/65 mt-2 block">SKU: {prod.sku}</span>
                  </div>

                  {/* Price and actions */}
                  <div className="mt-4 pt-3 border-t border-[#1e293b]/50 flex items-center justify-between">
                    <div>
                      {hasDiscount ? (
                        <div className="space-y-0.5">
                          <span className="text-xs text-[#94a3b8] line-through">₹{prod.price}</span>
                          <span className="text-base font-bold text-[#f59e0b] ml-1.5 block">₹{prod.discountedPrice}</span>
                        </div>
                      ) : (
                        <span className="text-base font-bold text-[#f59e0b]">₹{prod.price}</span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => handleOpenProduct(prod.id)}
                      className="p-1.5 bg-[#1e293b] hover:bg-[#f59e0b] hover:text-[#020617] text-[#f8fafc] rounded-xl text-xs transition-all flex items-center gap-1 font-semibold disabled:bg-slate-800 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <ShoppingBag size={12} />
                      Source
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* OVERLAY SPECIFICATIONS DETAIL MODAL */}
      {activeProduct && (
        <div className="fixed inset-0 bg-[#020617]/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-[#0f172a] text-[#f8fafc] rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-2xl relative border border-[#1e293b]">
            
            {/* Close button */}
            <button
              onClick={onClearSelectedProduct}
              className="absolute top-4 right-4 p-2 bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] rounded-full cursor-pointer z-10 transition-colors"
            >
              <X size={18} />
            </button>

            <div className="p-6 md:p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                
                {/* Images layout */}
                <div className="space-y-4">
                  <div className="bg-[#020617] rounded-2xl overflow-hidden aspect-square border border-[#1e293b] relative">
                    <img
                      src={activeProduct.imagePaths[activeImageIdx] || activeProduct.imagePaths[0]}
                      alt={activeProduct.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {/* Image indicators list */}
                  {activeProduct.imagePaths.length > 1 && (
                    <div className="flex gap-2.5">
                      {activeProduct.imagePaths.map((p, ix) => (
                        <button
                          key={ix}
                          onClick={() => setActiveImageIdx(ix)}
                          className={`w-14 h-14 rounded-lg overflow-hidden border-2 transition-all ${
                            activeImageIdx === ix ? 'border-[#f59e0b] scale-95' : 'border-[#1e293b]'
                          }`}
                        >
                          <img src={p} alt="Indicator" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  )}
                  {/* Reviews review metric summary */}
                  <div className="bg-[#020617] rounded-2xl p-4 border border-[#1e293b] space-y-2">
                    <div className="flex items-center gap-1.5 text-amber-500 text-xs font-bold">
                      <Star size={14} fill="currentColor" />
                      <Star size={14} fill="currentColor" />
                      <Star size={14} fill="currentColor" />
                      <Star size={14} fill="currentColor" />
                      <Star size={14} fill="currentColor" />
                      <span className="text-[#f8fafc] ml-1">5.0 / 5 (Corporate Rated)</span>
                    </div>
                    <p className="text-[11px] text-[#94a3b8] italic">
                      "Highly reliable logistical delivery to our hub. High curcumin content in spices was thoroughly lab-verified." - Chhattisgarh Agro Traders.
                    </p>
                  </div>
                </div>

                {/* Pricing Variants & Specs details */}
                <div className="space-y-6">
                  <div>
                    <span className="text-[10px] font-bold text-[#94a3b8] block uppercase tracking-widest">{activeProduct.category}</span>
                    <h2 className="text-xl md:text-2xl font-bold text-[#f8fafc] tracking-tight mt-1 leading-snug">{activeProduct.name}</h2>
                    <span className="text-xs font-mono text-[#94a3b8]/70 mt-2 block">Regulatory SKU: {activeProduct.sku} | Barcode: {activeProduct.barcode}</span>
                  </div>

                  {/* Pricing scale */}
                  <div className="p-4 bg-[#f59e0b]/5 border border-[#f59e0b]/20 rounded-2xl">
                    <span className="text-[10px] font-bold text-[#f59e0b] uppercase block tracking-wider">Wholesale Sourcing Rate</span>
                    <div className="flex items-baseline mt-1 gap-2">
                      {activeProduct.discountedPrice !== undefined ? (
                        <>
                          <span className="text-2xl font-black text-[#f8fafc]">₹{activeProduct.discountedPrice}</span>
                          <span className="text-xs text-[#94a3b8] line-through">₹{activeProduct.price}</span>
                          <span className="text-[10px] text-amber-500 font-bold">Auto discount rate active</span>
                        </>
                      ) : (
                        <span className="text-2xl font-black text-[#f8fafc]">₹{activeProduct.price}</span>
                      )}
                    </div>
                    <span className="text-[10px] text-[#94a3b8] block mt-1">Inclusive of state CGST & SGST parameters.</span>
                  </div>

                  {/* Stock status indicator */}
                  <div className="flex items-center gap-2 text-xs text-[#f8fafc]">
                    <span className="font-semibold text-[#94a3b8]">Inventory Allocation:</span>
                    {activeProduct.stock <= 0 || activeProduct.status === 'Out of Stock' ? (
                      <span className="bg-red-950 text-red-450 font-bold px-2 py-0.5 rounded-full text-[10px]">Depleted</span>
                    ) : (
                      <span className="bg-[#f59e0b]/10 text-[#f59e0b] font-bold px-2 py-0.5 rounded-full text-[10px] border border-[#f59e0b]/20">
                        {activeProduct.stock} Units Sourcing Ready
                      </span>
                    )}
                  </div>

                  <div>
                    <span className="text-xs font-bold text-[#f8fafc] block mb-2">Detailed Specifications:</span>
                    <p className="text-[#94a3b8] text-xs leading-relaxed">{activeProduct.description}</p>
                  </div>

                  {/* Specifications key-value pairs */}
                  {Object.keys(activeProduct.specifications || {}).length > 0 && (
                    <div className="border-t border-[#1e293b] pt-4">
                      <span className="text-xs font-bold text-[#f8fafc] block mb-2">Technical Analysis Sheet:</span>
                      <div className="grid grid-cols-2 gap-2 text-[11px] text-[#94a3b8]">
                        {Object.entries(activeProduct.specifications).map(([key, val]) => (
                          <div key={key} className="bg-[#020617] p-2 rounded-lg border border-[#1e293b]">
                            <span className="font-bold text-[#94a3b8] text-[9px] uppercase tracking-wider block">{key}</span>
                            <span className="font-bold text-[#f8fafc] whitespace-nowrap overflow-hidden text-ellipsis block mt-0.5">{val}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Product variants selection list */}
                  {activeProduct.variants && activeProduct.variants.length > 0 && (
                    <div className="border-t border-[#1e293b] pt-4 space-y-3">
                      {activeProduct.variants.map((variant) => (
                        <div key={variant.name}>
                          <span className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest block mb-1.5">{variant.name}:</span>
                          <div className="flex gap-2 flex-wrap">
                            {variant.options.map((opt) => {
                              const isSelected = variantSelections[variant.name] === opt;
                              return (
                                <button
                                  key={opt}
                                  onClick={() => setVariantSelections(v => ({ ...v, [variant.name]: opt }))}
                                  className={`text-xs px-3 py-1.5 rounded-lg border transition-all ${
                                    isSelected
                                      ? 'border-[#f59e0b] bg-[#f59e0b]/10 text-[#f59e0b] font-bold'
                                      : 'border-[#1e293b] bg-[#020617] hover:bg-[#1e293b] text-[#f8fafc]'
                                  }`}
                                >
                                  {opt}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Buy Block */}
                  <div className="border-t border-[#1e293b] pt-4 flex gap-4 items-center">
                    <div className="w-24">
                      <label className="block text-[10px] font-bold text-[#94a3b8] uppercase mb-1">Volume</label>
                      <div className="flex border border-[#1e293b] rounded-lg overflow-hidden bg-[#020617]">
                        <button
                          onClick={() => setPurchaseQuantity(q => Math.max(1, q - 1))}
                          className="px-2.5 py-1.5 bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] font-bold"
                        >
                          -
                        </button>
                        <input
                          type="number"
                          value={purchaseQuantity}
                          onChange={(e) => setPurchaseQuantity(Math.max(1, Number(e.target.value)))}
                          className="w-full text-center text-xs focus:outline-none text-[#f8fafc] bg-[#020617]"
                        />
                        <button
                          onClick={() => setPurchaseQuantity(q => q + 1)}
                          className="px-2.5 py-1.5 bg-[#1e293b] hover:bg-[#334155] text-[#f8fafc] font-bold"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={activeProduct.stock <= 0 || activeProduct.status === 'Out of Stock'}
                      onClick={() => {
                        onAddToCart(activeProduct, purchaseQuantity, variantSelections);
                        onClearSelectedProduct();
                      }}
                      className="flex-1 py-3 bg-[#f59e0b] hover:bg-[#d97706] disabled:bg-[#1e293b] text-[#020617] font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-[#f59e0b]/10"
                    >
                      <ShoppingBag size={14} />
                      Add Sourcing Allocation
                    </button>
                  </div>

                  {/* Frequently bought together module overlay */}
                  {frequentlyBought && (
                    <div className="border border-[#1e293b] p-3 bg-[#020617] rounded-2xl mt-4">
                      <span className="text-[10px] font-bold text-[#f59e0b] uppercase tracking-widest block mb-1.5 flex items-center gap-1">
                        <Sparkles size={11} /> Frequently Bought Together Combo
                      </span>
                      <div className="flex gap-3 items-center">
                        <img
                          src={frequentlyBought.imagePaths[0]}
                          alt={frequentlyBought.name}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 object-cover rounded-lg bg-[#0f172a] border border-[#1e293b] flex-shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <span className="font-bold text-xs text-[#f8fafc] block truncate">{frequentlyBought.name}</span>
                          <span className="text-[11px] font-medium text-amber-400">Add combo item for ₹{frequentlyBought.discountedPrice || frequentlyBought.price}</span>
                        </div>
                        <button
                          onClick={() => {
                            onAddToCart(frequentlyBought, 1);
                            alert(`Combo added: ${frequentlyBought.name}`);
                          }}
                          className="bg-[#f59e0b] hover:bg-[#d97706] text-[#020617] text-[10px] font-bold px-2 py-1.5 rounded-lg shrink-0 whitespace-nowrap cursor-pointer"
                        >
                          Combo Add
                        </button>
                      </div>
                    </div>
                  )}

                </div>

              </div>

              {/* Related products row section */}
              {relatedList.length > 0 && (
                <div className="border-t border-[#1e293b] pt-8 mt-8">
                  <h3 className="text-sm font-black text-[#f8fafc] uppercase tracking-wider mb-4">Related Logistic Inventory</h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {relatedList.map((rel) => (
                      <div
                        key={rel.id}
                        onClick={() => handleOpenProduct(rel.id)}
                        className="bg-[#020617] hover:bg-[#1e293b] border border-[#1e293b] p-3 rounded-2xl flex gap-3 cursor-pointer items-center transition-colors"
                      >
                        <img
                          src={rel.imagePaths[0]}
                          alt={rel.name}
                          className="w-12 h-12 object-cover rounded-xl bg-[#0f172a] border border-[#1e293b] flex-shrink-0"
                        />
                        <div className="min-w-0">
                          <span className="font-bold text-[11px] text-[#f8fafc] block truncate leading-tight">{rel.name}</span>
                          <span className="text-[11px] text-[#94a3b8] block truncate mt-0.5">{rel.category}</span>
                          <span className="font-black text-xs text-[#f59e0b] block mt-1">₹{rel.discountedPrice || rel.price}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
