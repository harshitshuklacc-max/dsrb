/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ShieldCheck, FileText, RefreshCw, Landmark, PhoneCall, MapPin } from 'lucide-react';

export default function PoliciesView() {
  const [activeTab, setActiveTab] = useState<'privacy' | 'terms' | 'refund'>('privacy');

  return (
    <div className="max-w-4xl mx-auto py-10 px-4">
      {/* Banner */}
      <div className="bg-slate-900 text-white rounded-2xl p-8 mb-10 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 bottom-0 translate-x-10 translate-y-10 opacity-10">
          <Landmark size={240} />
        </div>
        <span className="text-emerald-400 font-semibold tracking-widest text-xs uppercase">Corporate Legal and Terms</span>
        <h1 className="text-3xl md:text-4xl font-semibold tracking-tight mt-2 text-white">Trust, Fairness & Compliance</h1>
        <p className="text-slate-300 mt-2 max-w-xl text-sm">
          Detailed terms of service, shipping distribution guidelines, and returns support for DSRB Marketing Trading & Co. Ltd.
        </p>
      </div>

      {/* Accordion Selectors */}
      <div className="flex border-b border-slate-200 mb-8 max-w-lg">
        <button
          onClick={() => setActiveTab('privacy')}
          className={`flex-1 py-3 text-center font-medium text-sm border-b-2 transition-all flex items-center justify-center gap-2 ${
            activeTab === 'privacy'
              ? 'border-emerald-600 text-emerald-700 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck size={16} />
          Privacy Policy
        </button>
        <button
          onClick={() => setActiveTab('terms')}
          className={`flex-1 py-3 text-center font-medium text-sm border-b-2 transition-all flex items-center justify-center gap-2 ${
            activeTab === 'terms'
              ? 'border-emerald-600 text-emerald-700 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileText size={16} />
          Terms & Conditions
        </button>
        <button
          onClick={() => setActiveTab('refund')}
          className={`flex-1 py-3 text-center font-medium text-sm border-b-2 transition-all flex items-center justify-center gap-2 ${
            activeTab === 'refund'
              ? 'border-emerald-600 text-emerald-700 font-semibold'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <RefreshCw size={16} />
          Refund & Returns
        </button>
      </div>

      {/* Render Legal Content */}
      <div className="bg-white border border-slate-200/80 shadow-sm rounded-xl p-6 md:p-8 text-slate-700 leading-relaxed space-y-6 text-sm">
        {activeTab === 'privacy' && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <ShieldCheck className="text-emerald-600" />
              Privacy Policy - DSRB Marketing Trading & Co. Ltd.
            </h2>
            <p className="text-xs text-slate-500 mb-4">Last Updated: May 2026. Effective for Indian Regional Distribution Operations.</p>
            
            <p className="mb-4">
              DSRB Marketing Trading & Co. Ltd. (“we,” “us,” or “our”) respects your privacy and is dedicated to securing any personal data you submit. This Privacy Policy details how we accumulate, store, protect, and process user credentials and transaction records. Our distribution hub is physically based in <strong>Marwahi, Chhattisgarh, India</strong>.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">1. Scope of Information Gathered</h3>
            <p className="mb-4">
              We gather necessary details to execute eCommerce sales and maintain business records. This includes: names, corporate emails, delivery physical addresses, UPI addresses, mobile telephone credentials (e.g. <strong>+91 93996 27673</strong>), and detailed transaction purchase items. We never store raw credit card numbers or banking passwords.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">2. Processing of Customer Information</h3>
            <p className="mb-4">
              Data is parsed strictly to authenticate user checkout procedures, shipping route processing, tracking delivery statuses, managing refunds, and fulfilling local tax/GST auditing obligations in the country.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">3. Permanent Storage and Retention</h3>
            <p className="mb-4">
              To remain fully compliant with enterprise standards in India, we enforce premium permanent data storage policies. Active orders, customer receipts, and product modification history will be retained indefinitely unless explicitly requested for disposal by the account holder.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">4. Support and Concerns</h3>
            <div className="p-4 bg-slate-50 rounded-lg space-y-2 border border-slate-200 mt-4">
              <p className="font-semibold text-slate-800">Grievance Information Center:</p>
              <p className="flex items-center gap-2 text-slate-600 text-xs"><MapPin size={14} className="text-emerald-600" /> Marwahi, Chhattisgarh, India</p>
              <p className="flex items-center gap-2 text-slate-600 text-xs"><PhoneCall size={14} className="text-emerald-600" /> +91 93996 27673 (Officer In Charge)</p>
            </div>
          </div>
        )}

        {activeTab === 'terms' && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <FileText className="text-emerald-600" />
              Terms of Service & Delivery Guidelines
            </h2>
            <p className="text-xs text-slate-500 mb-4">Last Updated: May 2026. Governing Jurisdiction: High Court of Chhattisgarh, Bilaspur.</p>

            <p className="mb-4">
              Welcome to the digital trading marketplace of DSRB Marketing Trading & Co. Ltd. By placing a bulk retail or wholesale purchase through this eCommerce portal, you agree to comply with the terms defined herein.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">1. Wholesale Pricing & Product Accuracy</h3>
            <p className="mb-4">
              We strive to represent regional agricultural weights, grades, spices, and textiles as closely as possible. However, slight natural variances in raw organic commodities (e.g., turmeric curcumin ranges, handloom weavers’ filaments) are expected and constitute acceptable standards.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">2. Mandatory Audit and Product Publishing</h3>
            <p className="mb-4">
              All listed items are thoroughly inspected by DSRB Quality Controllers before being published. No items represent final contracts until an Administrator manually confirms and authorizes the order dispatch from our Chhattisgarh state warehouse.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">3. GST Compliance and Regional Billing</h3>
            <p className="mb-4">
              Every purchase statement includes integrated Central GST (CGST) and State GST (SGST) computations at Indian statutory rates. Official tax audit invoices are securely generated for accounting compliance.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">4. Unauthorized Conduct</h3>
            <p className="mb-4">
              Any attempt to submit bulk fake purchases, compromise inventory stocks, bypass authentication modules, or reverse-engineer pricing schemas is strictly prohibited and subject to legal action under the Indian Information Technology (IT) Act.
            </p>
          </div>
        )}

        {activeTab === 'refund' && (
          <div>
            <h2 className="text-xl font-bold text-slate-900 mb-4 flex items-center gap-2">
              <RefreshCw className="text-emerald-600" />
              Refund, Returns & Replacements Policies
            </h2>
            <p className="text-xs text-slate-500 mb-4">Effective: 7-Day Hassle-Free Returns for Chhattisgarh regional wholesales.</p>

            <p className="mb-4">
              At DSRB Marketing Trading & Co. Ltd., customer satisfaction in agricultural grains, handcrafted fabrics, and distribution materials is our core value. In any case of quality discrepancies, we offer clear replacement parameters.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
              <div className="border border-emerald-100 bg-emerald-50/50 p-4 rounded-xl">
                <span className="font-bold text-emerald-800 text-sm block">1. Return Timeline</span>
                <p className="text-xs text-emerald-700 mt-1">
                  Requests for replacements or returns must be logged within <strong>7 working days</strong> from the validated date of shipment arrival.
                </p>
              </div>
              <div className="border border-emerald-100 bg-emerald-50/50 p-4 rounded-xl">
                <span className="font-bold text-emerald-800 text-sm block">2. Eligible Products</span>
                <p className="text-xs text-emerald-700 mt-1">
                  Items must remain untampered, in original bags or packs, and preserve batch numbers, barcodes, and tax invoices.
                </p>
              </div>
            </div>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">3. Refund Processing Time</h3>
            <p className="mb-4">
              Once materials arrive at our distribution warehouse in Marwahi, the quality inspection team will evaluate them. Approved refunds are credited directly to the customer’s registered bank account or original UPI handler within <strong>3-5 banking days</strong>.
            </p>

            <h3 className="font-bold text-slate-900 text-base mt-6 mb-2">4. Return Dispatch Requests</h3>
            <p className="mb-4">
              To request a physical pick-up or report damaged goods, customers can instantly contact our support line directly via WhatsApp or call us at <strong>+91 93996 27673</strong>. Our drivers will verify pick-up schedules directly.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
