/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const DATA_DIR = path.join(process.cwd(), 'DB_store');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');

// High-security password hashing using built-in crypto module
export function hashPassword(password: string): string {
  const salt = 'dsrb_enterprise_salt_2026';
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

export interface Admin {
  username: string;
  passwordHash: string;
  role: 'SuperAdmin' | 'SalesManager' | 'InventoryManager';
  permissions: string[];
  createdAt: string;
  deleted?: boolean;
}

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
  deleted?: boolean;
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
  items: {
    productId: string;
    name: string;
    sku: string;
    price: number;
    quantity: number;
    variantSelected?: Record<string, string>;
  }[];
  totalAmount: number;
  gstAmount: number;
  paymentMethod: 'Razorpay' | 'UPI' | 'Credit Card' | 'Debit Card' | 'Net Banking' | 'COD';
  paymentStatus: 'Pending' | 'Completed' | 'Failed' | 'Refunded';
  shippingStatus: 'Placed' | 'Processing' | 'Shipped' | 'Out for Delivery' | 'Delivered' | 'Returned' | 'Cancelled';
  trackingNumber?: string;
  createdAt: string;
  invoicePath?: string;
  deleted?: boolean;
}

export interface Customer {
  id: string;
  email: string;
  passwordHash: string;
  name: string;
  phone: string;
  verified: boolean;
  addresses: {
    id: string;
    street: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  }[];
  wishlist: string[]; // Product IDs
  cart: { productId: string; quantity: number; variants?: Record<string, string> }[];
  createdAt: string;
  deleted?: boolean;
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

export interface AuditLog {
  id: string;
  username: string;
  action: string;
  details: string;
  timestamp: string;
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

// Global In-Memory Database State
class FileDatabase {
  public admins: Admin[] = [];
  public products: Product[] = [];
  public categories: Category[] = [];
  public orders: Order[] = [];
  public customers: Customer[] = [];
  public coupons: Coupon[] = [];
  public auditLogs: AuditLog[] = [];
  public settings: WebSettings = {
    siteTitle: 'DSRB Marketing Trading & Co. Ltd.',
    companyPhone: '+91 93996 27673',
    companyLocation: 'Marwahi, Chhattisgarh, India',
    companyEmail: 'info@dsrbtrading.com',
    whatsappMessage: 'Hello, I have an inquiry with DSRB Marketing Trading.',
    bannerTitle: 'Global Trading, Local Reliability',
    bannerSubtitle: 'Official Wholesale, Distribution, and Retail Platform of DSRB in Chhattisgarh.',
    bannerImageUrl: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=1200',
    promotionalBannerText: 'Premium Indian Spices, Agro Products & Consumer Goods',
  };

  constructor() {
    this.init();
  }

  private init() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    if (!fs.existsSync(BACKUPS_DIR)) {
      fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    }

    this.loadAll();
    this.seedDefaultData();
  }

  private loadTable(filename: string, defaultValue: any): any {
    const filePath = path.join(DATA_DIR, filename);
    if (fs.existsSync(filePath)) {
      try {
        return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      } catch (e) {
        console.error(`Error loading database file ${filename}:`, e);
        return defaultValue;
      }
    }
    return defaultValue;
  }

  private saveTable(filename: string, data: any) {
    const filePath = path.join(DATA_DIR, filename);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
  }

  public loadAll() {
    this.admins = this.loadTable('admins.json', []);
    this.products = this.loadTable('products.json', []);
    this.categories = this.loadTable('categories.json', []);
    this.orders = this.loadTable('orders.json', []);
    this.customers = this.loadTable('customers.json', []);
    this.coupons = this.loadTable('coupons.json', []);
    this.auditLogs = this.loadTable('audit_logs.json', []);
    this.settings = this.loadTable('settings.json', this.settings);
  }

  public saveAll() {
    this.saveTable('admins.json', this.admins);
    this.saveTable('products.json', this.products);
    this.saveTable('categories.json', this.categories);
    this.saveTable('orders.json', this.orders);
    this.saveTable('customers.json', this.customers);
    this.saveTable('coupons.json', this.coupons);
    this.saveTable('audit_logs.json', this.auditLogs);
    this.saveTable('settings.json', this.settings);
  }

  public addAuditLog(username: string, action: string, details: string) {
    const log: AuditLog = {
      id: 'LOG-' + Math.random().toString(36).substr(2, 9).toUpperCase(),
      username,
      action,
      details,
      timestamp: new Date().toISOString(),
    };
    this.auditLogs.unshift(log);
    if (this.auditLogs.length > 2000) {
      this.auditLogs = this.auditLogs.slice(0, 2000); // Limit logs
    }
    this.saveTable('audit_logs.json', this.auditLogs);
  }

  private seedDefaultData() {
    // 1. Seed Mandatory Administrator Account
    const defaultAdminUsername = 'Checeduser';
    const hasDefaultAdmin = this.admins.some((a) => a.username === defaultAdminUsername);
    if (!hasDefaultAdmin) {
      this.admins.push({
        username: defaultAdminUsername,
        passwordHash: hashPassword('dsrbadmin@#2426'),
        role: 'SuperAdmin',
        permissions: ['all'],
        createdAt: new Date().toISOString(),
      });
      this.addAuditLog('System', 'SEED_ADMIN', 'Seeded default administrator account: Checeduser');
    }

    // 2. Seed Default Categories
    if (this.categories.length === 0) {
      const defaultCategories: Category[] = [
        { id: 'cat-groceries', name: 'Premium Groceries & Spices' },
        { id: 'cat-agricultural', name: 'Agricultural Materials' },
        { id: 'cat-textiles', name: 'Traditional Textiles' },
        { id: 'cat-fmcg', name: 'FMCG and Household Goods' },
      ];
      this.categories = defaultCategories;
      this.addAuditLog('System', 'SEED_CATEGORIES', 'Seeded default categories');
    }

    // 3. Seed Default Products
    // No default products seeded. Only added by admin.
    if (this.products.length === 0) {
      this.products = [];
    }

    if (this.coupons.length === 0) {
      this.coupons = [
        { code: 'DSRBWELCOME', discountPercent: 10, maxDiscount: 500, minOrderAmount: 999, expiryDate: '2027-12-31', active: true },
        { code: 'MARWAHI20', discountPercent: 20, maxDiscount: 2000, minOrderAmount: 2000, expiryDate: '2027-12-31', active: true }
      ];
      this.addAuditLog('System', 'SEED_COUPONS', 'Seeded welcoming promotional store coupons');
    }

    this.saveAll();
  }

  // Backup & Recovery Module
  public createBackup(adminUsername: string): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const backupName = `backup-${timestamp}.json`;
    const backupPath = path.join(BACKUPS_DIR, backupName);

    const payload = {
      backupDate: new Date().toISOString(),
      creator: adminUsername,
      data: {
        admins: this.admins,
        products: this.products,
        categories: this.categories,
        orders: this.orders,
        customers: this.customers,
        coupons: this.coupons,
        settings: this.settings,
        auditLogs: this.auditLogs,
      }
    };

    fs.writeFileSync(backupPath, JSON.stringify(payload, null, 2), 'utf-8');
    this.addAuditLog(adminUsername, 'BACKUP_CREATE', `Successfully created full database backup: ${backupName}`);
    return backupName;
  }

  public getBackupsList() {
    if (!fs.existsSync(BACKUPS_DIR)) return [];
    try {
      return fs.readdirSync(BACKUPS_DIR)
        .filter(f => f.startsWith('backup-') && f.endsWith('.json'))
        .map(f => {
          const stats = fs.statSync(path.join(BACKUPS_DIR, f));
          return {
            filename: f,
            createdTime: stats.birthtime.toISOString(),
            sizeKb: Math.round(stats.size / 102.4) / 10
          };
        }).sort((a,b) => b.filename.localeCompare(a.filename));
    } catch (e) {
      console.error(e);
      return [];
    }
  }

  public restoreBackup(adminUsername: string, filename: string): boolean {
    const backupPath = path.join(BACKUPS_DIR, filename);
    if (!fs.existsSync(backupPath)) return false;

    try {
      const payload = JSON.parse(fs.readFileSync(backupPath, 'utf-8'));
      if (payload && payload.data) {
        const d = payload.data;
        if (d.admins) this.admins = d.admins;
        if (d.products) this.products = d.products;
        if (d.categories) this.categories = d.categories;
        if (d.orders) this.orders = d.orders;
        if (d.customers) this.customers = d.customers;
        if (d.coupons) this.coupons = d.coupons;
        if (d.settings) this.settings = d.settings;
        if (d.auditLogs) this.auditLogs = d.auditLogs;

        this.saveAll();
        this.addAuditLog(adminUsername, 'BACKUP_RESTORE', `Restored active database from snapshot: ${filename}`);
        return true;
      }
      return false;
    } catch (e) {
      console.error('Failed to restore backup:', e);
      return false;
    }
  }
}

export const dbStore = new FileDatabase();
