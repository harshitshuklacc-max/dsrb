/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  discountedPrice?: number;
  sku: string;
  barcode: string;
  category: string;
  subcategory?: string;
  imagePaths: string[];
  status: 'Draft' | 'Pending Review' | 'Published' | 'Out of Stock' | 'Hidden' | 'Archived';
  variants: { name: string; options: string[]; priceModifier?: number }[];
  specifications: Record<string, string>;
  stock: number;
  minStockLimit: number;
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;
}

export interface Category {
  id: string;
  name: string;
  parent?: string;
}

export interface OrderItem {
  productId: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  variantSelected?: Record<string, string>;
}

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  address: {
    street: string;
    city: string;
    state: string;
    pincode: string;
  };
  items: OrderItem[];
  totalAmount: number;
  gstAmount: number;
  paymentMethod: 'Razorpay' | 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking' | 'COD';
  paymentStatus: 'Pending' | 'Completed' | 'Failed' | 'Refunded';
  shippingStatus: 'Placed' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Returned' | 'Cancelled';
  trackingNumber?: string;
  createdAt: string;
}

export interface CustomerAddress {
  id: string;
  street: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface Customer {
  id: string;
  email: string;
  name: string;
  phone: string;
  verified: boolean;
  addresses: CustomerAddress[];
  wishlist: string[];
  cart: { productId: string; quantity: number; variants?: Record<string, string> }[];
  createdAt: string;
}

export interface AuditLog {
  id: string;
  username: string;
  action: string;
  details: string;
  timestamp: string;
}

export interface Coupon {
  code: string;
  discountPercent: number;
  maxDiscount: number;
  minOrderAmount: number;
  expiryDate: string;
  active: boolean;
  deleted?: boolean;
}

export interface WebSettings {
  siteTitle: string;
  companyPhone: string;
  companyLocation: string;
  companyEmail: string;
  whatsappMessage: string;
  bannerTitle: string;
  bannerSubtitle: string;
  bannerImageUrl: string;
  promotionalBannerText: string;
}

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  completedOrdersCount: number;
  totalProducts: number;
  totalCustomers: number;
  outOfStockCount: number;
  lowStockCount: number;
  gstSummaryCollected: number;
  averageOrderValue: number;
  topPerformingProducts: {
    id: string;
    name: string;
    sku: string;
    stock: number;
    price: number;
    quantitySold: number;
    totalSalesValue: number;
  }[];
  lowStockAlertList: {
    id: string;
    name: string;
    sku: string;
    stock: number;
    minLimit: number;
  }[];
}

export interface Admin {
  username: string;
  role: 'SuperAdmin' | 'SalesManager' | 'InventoryManager';
  permissions: string[];
}

export interface CatalogImportResponse {
  importedCount: number;
  products: Product[];
}

