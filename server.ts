/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { dbStore, hashPassword, Product, Order, Customer, Coupon, Category, Admin } from './server/db';

const app = express();
const PORT = 3000;

// Increase parsing limit for large catalog uploads
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// ----------------------------------------------------
// Lazy-initialized Gemini Client
// ----------------------------------------------------
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY is not configured in the Secrets panel.');
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// ----------------------------------------------------
// Active Session Manager (RBAC Authorization)
// ----------------------------------------------------
const ACTIVE_SESSIONS = new Map<string, { username?: string; customerId?: string; role?: string; expiry: number }>();

function createSession(data: { username?: string; customerId?: string; role?: string }): string {
  const token = 'TOK-' + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
  const expiry = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  ACTIVE_SESSIONS.set(token, { ...data, expiry });
  return token;
}

// Middewares for RBAC
const authenticateAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.status(401).json({ error: 'Authorization header required' });
    return;
  }
  const token = authHeader.replace('Bearer ', '');
  const session = ACTIVE_SESSIONS.get(token);

  if (!session || session.expiry < Date.now() || !session.username) {
    res.status(401).json({ error: 'Invalid or expired administrator token' });
    return;
  }
  // Attach admin user
  (req as any).adminUsername = session.username;
  (req as any).adminRole = session.role;
  next();
};

const optionalAuthenticate = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  const authHeader = req.headers.authorization;
  if (authHeader) {
    const token = authHeader.replace('Bearer ', '');
    const session = ACTIVE_SESSIONS.get(token);
    if (session && session.expiry > Date.now()) {
      if (session.username) {
        (req as any).adminUsername = session.username;
        (req as any).adminRole = session.role;
      } else if (session.customerId) {
        (req as any).customerId = session.customerId;
      }
    }
  }
  next();
};

// ----------------------------------------------------
// Public APIs
// ----------------------------------------------------

// 1. Get Settings
app.get('/api/settings', (req, res) => {
  res.json({
    settings: dbStore.settings,
    company: 'DSRB Marketing Trading & Co. Ltd.',
    phone: '+91 93996 27673',
    location: 'Marwahi, Chhattisgarh, India'
  });
});

// 2. Fetch Categories
app.get('/api/categories', (req, res) => {
  const activeCategories = dbStore.categories.filter((c) => !c.deleted);
  res.json({ categories: activeCategories });
});

// 3. Fetch Products (Public can only view Published products)
app.get('/api/products', optionalAuthenticate, (req, res) => {
  const isAdmin = !!(req as any).adminUsername;
  let list = dbStore.products.filter((p) => !p.deleted);

  if (!isAdmin) {
    // Regular clients can ONLY view Published status
    list = list.filter((p) => p.status === 'Published');
  }

  // Handle Search and Category Filter
  const q = req.query.q ? String(req.query.q).toLowerCase() : '';
  const cat = req.query.category ? String(req.query.category) : '';

  if (q) {
    list = list.filter((p) =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.barcode.includes(q)
    );
  }

  if (cat) {
    list = list.filter((p) => p.category === cat);
  }

  res.json({ products: list });
});

// 4. Fetch Single Product Detail
app.get('/api/products/:id', optionalAuthenticate, (req, res) => {
  const isAdmin = !!(req as any).adminUsername;
  const product = dbStore.products.find((p) => p.id === req.params.id && !p.deleted);

  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  if (!isAdmin && product.status !== 'Published') {
    res.status(403).json({ error: 'Access denied: Product is unpublished or draft' });
    return;
  }

  res.json({ product });
});

// ----------------------------------------------------
// Authentication Endpoints
// ----------------------------------------------------

// Admin Login
app.post('/api/auth/admin/login', (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    res.status(400).json({ error: 'Username and password are required' });
    return;
  }

  const admin = dbStore.admins.find((a) => a.username.toLowerCase() === username.toLowerCase() && !a.deleted);
  if (!admin || admin.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: 'Invalid administrator credentials' });
    return;
  }

  const token = createSession({ username: admin.username, role: admin.role });
  dbStore.addAuditLog(admin.username, 'LOGIN_SUCCESS', `Administrator dashboard login successfully`);
  res.json({ token, username: admin.username, role: admin.role, permissions: admin.permissions });
});

// Customer Register
app.post('/api/auth/customer/register', (req, res) => {
  const { email, password, name, phone } = req.body;
  if (!email || !password || !name) {
    res.status(400).json({ error: 'Email, name, and password are required' });
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  if (dbStore.customers.some((c) => c.email === normalizedEmail && !c.deleted)) {
    res.status(400).json({ error: 'Customer already registered with this email address' });
    return;
  }

  const newCustomer: Customer = {
    id: 'CUST-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
    email: normalizedEmail,
    passwordHash: hashPassword(password),
    name: name.trim(),
    phone: phone || '',
    verified: true, // Defaulting auto-verified for onboarding simplicity
    addresses: [],
    wishlist: [],
    cart: [],
    createdAt: new Date().toISOString()
  };

  dbStore.customers.push(newCustomer);
  dbStore.saveAll();

  const token = createSession({ customerId: newCustomer.id });
  res.json({ token, id: newCustomer.id, email: newCustomer.email, name: newCustomer.name, phone: newCustomer.phone });
});

// Customer Login
app.post('/api/auth/customer/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: 'Email and password are required' });
    return;
  }

  const normalizedEmail = email.toLowerCase().trim();
  const customer = dbStore.customers.find((c) => c.email === normalizedEmail && !c.deleted);

  if (!customer || customer.passwordHash !== hashPassword(password)) {
    res.status(401).json({ error: 'Invalid email or password' });
    return;
  }

  const token = createSession({ customerId: customer.id });
  res.json({
    token,
    customer: {
      id: customer.id,
      email: customer.email,
      name: customer.name,
      phone: customer.phone,
      addresses: customer.addresses,
      wishlist: customer.wishlist,
      cart: customer.cart
    }
  });
});

// Get/Update Customer Profile
app.get('/api/customer/profile', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.status(401).json({ error: 'Auth token required' });
    return;
  }
  const token = authHeader.replace('Bearer ', '');
  const session = ACTIVE_SESSIONS.get(token);

  if (!session || session.expiry < Date.now() || !session.customerId) {
    res.status(401).json({ error: 'Invalid or expired session' });
    return;
  }

  const customer = dbStore.customers.find((c) => c.id === session.customerId && !c.deleted);
  if (!customer) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }

  res.json({ customer });
});

// Update Cart/Wishlist
app.post('/api/customer/profile/sync', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.status(401).json({ error: 'Auth token required' });
    return;
  }
  const token = authHeader.replace('Bearer ', '');
  const session = ACTIVE_SESSIONS.get(token);

  if (!session || session.expiry < Date.now() || !session.customerId) {
    res.status(401).json({ error: 'Invalid session' });
    return;
  }

  const customer = dbStore.customers.find((c) => c.id === session.customerId && !c.deleted);
  if (!customer) {
    res.status(404).json({ error: 'Customer not found' });
    return;
  }

  const { cart, wishlist, addresses } = req.body;
  if (Array.isArray(cart)) customer.cart = cart;
  if (Array.isArray(wishlist)) customer.wishlist = wishlist;
  if (Array.isArray(addresses)) customer.addresses = addresses;

  dbStore.saveAll();
  res.json({ success: true, customer });
});

// ----------------------------------------------------
// Order Management (Transaction authorizers)
// ----------------------------------------------------

// 1. Submit New Order
app.post('/api/orders', optionalAuthenticate, (req, res) => {
  const { customerName, customerEmail, customerPhone, address, items, paymentMethod, couponCode } = req.body;

  if (!customerName || !customerPhone || !address || !items || !items.length) {
    res.status(400).json({ error: 'Incomplete checkout parameters' });
    return;
  }

  // Calculate prices and deduct stock strictly
  let totalAmount = 0;
  const processedItems = [];

  for (const item of items) {
    const product = dbStore.products.find((p) => p.id === item.productId && !p.deleted);
    if (!product) {
      res.status(400).json({ error: `Product not found: ${item.productId}` });
      return;
    }

    if (product.status !== 'Published') {
      res.status(400).json({ error: `Product "${product.name}" is currently unavailable` });
      return;
    }

    const itemQty = Number(item.quantity);
    if (product.stock < itemQty) {
      res.status(400).json({ error: `Insufficient stock for "${product.name}". Only ${product.stock} left.` });
      return;
    }

    // Deduct stock right away (durable real-time tracking)
    product.stock -= itemQty;
    if (product.stock <= 0) {
      product.status = 'Out of Stock';
    }

    const itemPrice = product.discountedPrice !== undefined ? product.discountedPrice : product.price;
    totalAmount += itemPrice * itemQty;

    processedItems.push({
      productId: product.id,
      name: product.name,
      sku: product.sku,
      price: itemPrice,
      quantity: itemQty,
      variantSelected: item.variantSelected || {}
    });
  }

  // Apply Coupon if valid
  if (couponCode) {
    const coupon = dbStore.coupons.find((c) => c.code.toUpperCase() === couponCode.toUpperCase() && c.active && !c.deleted);
    if (coupon) {
      if (totalAmount >= coupon.minOrderAmount) {
        const discountVal = Math.min((totalAmount * coupon.discountPercent) / 100, coupon.maxDiscount);
        totalAmount -= discountVal;
      }
    }
  }

  // Corporate GST Calculation (18% included inside the total amount parameter)
  const gstAmount = Math.round((totalAmount - totalAmount / 1.18) * 100) / 100;

  const newOrderId = 'ORD-' + Date.now().toString().substr(-6) + '-' + Math.floor(100 + Math.random() * 900);
  const newOrder: Order = {
    id: newOrderId,
    customerId: (req as any).customerId || 'GUEST',
    customerName,
    customerEmail: customerEmail || 'guest@dsrbtrading.com',
    customerPhone,
    address,
    items: processedItems,
    totalAmount,
    gstAmount,
    paymentMethod,
    paymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Completed', // Seamless instant checkout for cards/UPI
    shippingStatus: 'Placed',
    createdAt: new Date().toISOString()
  };

  dbStore.orders.push(newOrder);

  // If customer is authenticated, clear shopping cart
  if ((req as any).customerId) {
    const customer = dbStore.customers.find((c) => c.id === (req as any).customerId);
    if (customer) {
      customer.cart = [];
    }
  }

  dbStore.saveAll();
  dbStore.addAuditLog('System', 'ORDER_CREATE', `Customer placed order ${newOrderId}. Amount: ₹${totalAmount}`);

  res.json({ success: true, orderId: newOrderId, order: newOrder });
});

// 2. Track Single Order (Public)
app.get('/api/orders/track/:id', (req, res) => {
  const order = dbStore.orders.find((o) => o.id === req.params.id && !o.deleted);
  if (!order) {
    res.status(404).json({ error: 'Order not found for tracking code' });
    return;
  }
  res.json({ order });
});

// 3. Customer order history
app.get('/api/customer/orders', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    res.status(401).json({ error: 'Auth token required' });
    return;
  }
  const token = authHeader.replace('Bearer ', '');
  const session = ACTIVE_SESSIONS.get(token);

  if (!session || !session.customerId) {
    res.status(401).json({ error: 'Invalid session' });
    return;
  }

  const customerOrders = dbStore.orders.filter((o) => o.customerId === session.customerId && !o.deleted);
  res.json({ orders: customerOrders });
});

// ----------------------------------------------------
// Enterprise Admin Authorized API Routes
// ----------------------------------------------------

// 1. Fetch Admin Profile
app.get('/api/admin/profile', authenticateAdmin, (req, res) => {
  const username = (req as any).adminUsername;
  const admin = dbStore.admins.find((a) => a.username === username);
  if (!admin) {
    res.status(404).json({ error: 'Admin user not found' });
    return;
  }
  res.json({ username: admin.username, role: admin.role, permissions: admin.permissions });
});

// 2. Fetch All Admin Users
app.get('/api/admin/users', authenticateAdmin, (req, res) => {
  res.json({ admins: dbStore.admins.filter(a => !a.deleted) });
});

// 3. Create/Edit/Delete Admin Users (RBAC SuperAdmin control)
app.post('/api/admin/users', authenticateAdmin, (req, res) => {
  if ((req as any).adminRole !== 'SuperAdmin') {
    res.status(403).json({ error: 'SuperAdmin permission required' });
    return;
  }

  const { username, password, role, permissions } = req.body;
  if (!username || !role) {
    res.status(400).json({ error: 'Username and Role are required' });
    return;
  }

  const existing = dbStore.admins.find(a => a.username.toLowerCase() === username.toLowerCase());
  if (existing) {
    res.status(400).json({ error: 'Administrator with this name already exists' });
    return;
  }

  const newAdmin: Admin = {
    username: username.trim(),
    passwordHash: hashPassword(password || 'dsrbadmin@#2426'),
    role,
    permissions: permissions || ['all'],
    createdAt: new Date().toISOString()
  };

  dbStore.admins.push(newAdmin);
  dbStore.saveAll();
  dbStore.addAuditLog((req as any).adminUsername, 'ADMIN_CREATE', `Created admin staff user: ${username}`);
  res.json({ success: true, admin: { username: newAdmin.username, role: newAdmin.role } });
});

// Remove Admin User
app.delete('/api/admin/users/:username', authenticateAdmin, (req, res) => {
  if ((req as any).adminRole !== 'SuperAdmin') {
    res.status(403).json({ error: 'SuperAdmin permission required' });
    return;
  }

  const user = req.params.username;
  if (user === 'Checeduser') {
    res.status(400).json({ error: 'Cannot remove default root administrator' });
    return;
  }

  const admin = dbStore.admins.find(a => a.username === user);
  if (admin) {
    admin.deleted = true;
    dbStore.saveAll();
    dbStore.addAuditLog((req as any).adminUsername, 'ADMIN_REMOVE', `Deactivated administrator account: ${user}`);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Admin not found' });
  }
});

// 4. Products Management & Publishing Center
app.post('/api/admin/products', authenticateAdmin, (req, res) => {
  const { name, description, price, discountedPrice, sku, barcode, category, subcategory, stock, minStockLimit, variants, specifications, imagePaths, status } = req.body;

  if (!name || !price || !sku || !barcode || !category) {
    res.status(400).json({ error: 'Missing mandatory fields' });
    return;
  }

  if (dbStore.products.some(p => p.sku === sku && !p.deleted)) {
    res.status(400).json({ error: 'Product SKU already exists' });
    return;
  }

  const newProduct: Product = {
    id: 'PROD-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
    name: name.trim(),
    description: description || '',
    price: Number(price),
    discountedPrice: discountedPrice ? Number(discountedPrice) : undefined,
    sku: sku.trim(),
    barcode: barcode.trim(),
    category,
    subcategory,
    imagePaths: imagePaths || ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=600'],
    status: status || 'Draft', // Default MUST be draft per constraints
    variants: variants || [],
    specifications: specifications || {},
    stock: Number(stock !== undefined ? stock : 100),
    minStockLimit: Number(minStockLimit !== undefined ? minStockLimit : 10),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  dbStore.products.push(newProduct);
  dbStore.saveAll();
  dbStore.addAuditLog((req as any).adminUsername, 'PRODUCT_CREATE', `Created product "${newProduct.name}" initialized as "${newProduct.status}"`);
  res.json({ success: true, product: newProduct });
});

// Duplicate product helper
app.post('/api/admin/products/duplicate', authenticateAdmin, (req, res) => {
  const { productId } = req.body;
  const original = dbStore.products.find(p => p.id === productId && !p.deleted);
  if (!original) {
    res.status(404).json({ error: 'Product to duplicate not found' });
    return;
  }

  const cleanSku = original.sku + '-DUP-' + Math.floor(Math.random() * 900);
  const cleanBarcode = original.barcode + '9';

  const duplicated: Product = {
    ...original,
    id: 'PROD-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
    name: original.name + ' (Copy)',
    sku: cleanSku,
    barcode: cleanBarcode,
    status: 'Draft', // Duplicated copies MUST remain in Draft status
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };

  dbStore.products.push(duplicated);
  dbStore.saveAll();
  dbStore.addAuditLog((req as any).adminUsername, 'PRODUCT_DUPLICATE', `Duplicated product "${original.name}" into Draft "${duplicated.name}"`);
  res.json({ success: true, product: duplicated });
});

// Edit Product
app.put('/api/admin/products/:id', authenticateAdmin, (req, res) => {
  const product = dbStore.products.find((p) => p.id === req.params.id && !p.deleted);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  const { name, description, price, discountedPrice, sku, barcode, category, subcategory, stock, minStockLimit, variants, specifications, imagePaths, status } = req.body;

  if (name) product.name = name;
  if (description !== undefined) product.description = description;
  if (price !== undefined) product.price = Number(price);
  if (discountedPrice !== undefined) product.discountedPrice = discountedPrice ? Number(discountedPrice) : undefined;
  if (sku) product.sku = sku;
  if (barcode) product.barcode = barcode;
  if (category) product.category = category;
  if (subcategory !== undefined) product.subcategory = subcategory;
  if (stock !== undefined) {
    product.stock = Number(stock);
    if (product.stock > 0 && product.status === 'Out of Stock') {
      product.status = 'Draft'; // Re-entering active database but stays safe draft trigger
    }
  }
  if (minStockLimit !== undefined) product.minStockLimit = Number(minStockLimit);
  if (variants) product.variants = variants;
  if (specifications) product.specifications = specifications;
  if (imagePaths) product.imagePaths = imagePaths;
  if (status) {
    // Record audit if the status actually changed (crucial check)
    if (product.status !== status) {
      dbStore.addAuditLog((req as any).adminUsername, 'PRODUCT_STATUS_CHANGE', `Changed status for product "${product.name}" from ${product.status} to ${status}`);
      product.status = status;
    }
  }

  product.updatedAt = new Date().toISOString();
  dbStore.saveAll();
  res.json({ success: true, product });
});

// Soft Delete (Restoreable)
app.delete('/api/admin/products/:id', authenticateAdmin, (req, res) => {
  const product = dbStore.products.find((p) => p.id === req.params.id && !p.deleted);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  product.deleted = true;
  dbStore.saveAll();
  dbStore.addAuditLog((req as any).adminUsername, 'PRODUCT_DELETE', `Soft deleted product "${product.name}" (${product.sku})`);
  res.json({ success: true });
});

// Restore deleted product
app.post('/api/admin/products/restore', authenticateAdmin, (req, res) => {
  const { productId } = req.body;
  const product = dbStore.products.find((p) => p.id === productId);
  if (!product) {
    res.status(404).json({ error: 'Product not found' });
    return;
  }

  product.deleted = false;
  product.status = 'Draft'; // Force Draft on restore for security unpublishing
  dbStore.saveAll();
  dbStore.addAuditLog((req as any).adminUsername, 'PRODUCT_RESTORE', `Restored soft-deleted product as Draft: "${product.name}"`);
  res.json({ success: true, product });
});

// Categories Management
app.post('/api/admin/categories', authenticateAdmin, (req, res) => {
  const { name, parent } = req.body;
  if (!name) {
    res.status(400).json({ error: 'Category Name is required' });
    return;
  }

  const id = 'cat-' + name.toLowerCase().replace(/[^a-z0-9]/g, '-');
  const existing = dbStore.categories.find(c => c.id === id);
  if (existing) {
    if (existing.deleted) {
      existing.deleted = false;
      dbStore.saveAll();
      res.json({ success: true, category: existing });
    } else {
      res.status(400).json({ error: 'Category already exists' });
    }
    return;
  }

  const newCat: Category = { id, name, parent };
  dbStore.categories.push(newCat);
  dbStore.saveAll();
  dbStore.addAuditLog((req as any).adminUsername, 'CATEGORY_CREATE', `Created store category "${name}"`);
  res.json({ success: true, category: newCat });
});

// Delete Category
app.delete('/api/admin/categories/:id', authenticateAdmin, (req, res) => {
  const cat = dbStore.categories.find(c => c.id === req.params.id);
  if (cat) {
    cat.deleted = true;
    dbStore.saveAll();
    dbStore.addAuditLog((req as any).adminUsername, 'CATEGORY_DELETE', `Soft deleted category "${cat.name}"`);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Category not found' });
  }
});

// ----------------------------------------------------
// Inventory stock movement log simulation
// ----------------------------------------------------
app.get('/api/admin/inventory/movement-logs', authenticateAdmin, (req, res) => {
  // Return movement simulation based on order history and edit logs
  const logs = dbStore.auditLogs
    .filter((log) => log.action.includes('PRODUCT_') || log.action === 'ORDER_CREATE')
    .map((log) => ({
      id: log.id,
      timestamp: log.timestamp,
      operator: log.username,
      description: log.details
    }));
  res.json({ logs });
});

// ----------------------------------------------------
// Order Process Center
// ----------------------------------------------------
app.get('/api/admin/orders', authenticateAdmin, (req, res) => {
  res.json({ orders: dbStore.orders.filter(o => !o.deleted) });
});

// Update Order Shipping or Payment
app.put('/api/admin/orders/:id', authenticateAdmin, (req, res) => {
  const order = dbStore.orders.find((o) => o.id === req.params.id && !o.deleted);
  if (!order) {
    res.status(404).json({ error: 'Order not found' });
    return;
  }

  const { shippingStatus, paymentStatus, trackingNumber } = req.body;

  if (shippingStatus) {
    dbStore.addAuditLog((req as any).adminUsername, 'ORDER_SHIPPING_CHANGE', `Updated order ${order.id} status to: ${shippingStatus}`);
    order.shippingStatus = shippingStatus;

    // Soft delete / reverse stocks if cancelled or returned
    if (shippingStatus === 'Cancelled' || shippingStatus === 'Returned') {
      for (const item of order.items) {
        const prod = dbStore.products.find(p => p.id === item.productId);
        if (prod) {
          prod.stock += item.quantity; // Restore inventory stock
          if (prod.status === 'Out of Stock') {
            prod.status = 'Published'; // Return to visible state
          }
        }
      }
    }
  }

  if (paymentStatus) {
    order.paymentStatus = paymentStatus;
  }

  if (trackingNumber) {
    order.trackingNumber = trackingNumber;
  }

  dbStore.saveAll();
  res.json({ success: true, order });
});

// ----------------------------------------------------
// Audit Logs & Backups APIs
// ----------------------------------------------------
app.get('/api/admin/logs', authenticateAdmin, (req, res) => {
  res.json({ logs: dbStore.auditLogs });
});

// Create Backup
app.post('/api/admin/backups', authenticateAdmin, (req, res) => {
  try {
    const filename = dbStore.createBackup((req as any).adminUsername);
    res.json({ success: true, filename });
  } catch (e: any) {
    res.status(500).json({ error: 'Failed to write backup snapshot: ' + e.message });
  }
});

// Get backups list
app.get('/api/admin/backups', authenticateAdmin, (req, res) => {
  res.json({ backups: dbStore.getBackupsList() });
});

// Restore Backup
app.post('/api/admin/backups/restore', authenticateAdmin, (req, res) => {
  const { filename } = req.body;
  if (!filename) {
    res.status(400).json({ error: 'Filename is required' });
    return;
  }

  const success = dbStore.restoreBackup((req as any).adminUsername, filename);
  if (success) {
    res.json({ success: true });
  } else {
    res.status(400).json({ error: 'Restore operation failed. Verify the file exists.' });
  }
});

// ----------------------------------------------------
// Automated Product Creation From PDF / Plain Catalog via Gemini
// ----------------------------------------------------
app.post('/api/admin/catalog-import', authenticateAdmin, async (req, res) => {
  const { catalogText, customPrompt } = req.body;

  if (!catalogText) {
    res.status(400).json({ error: 'Raw catalog text or PDF text content is required' });
    return;
  }

  try {
    const ai = getGeminiClient();
    const systemPrompt = `You are a professional catalog data ingestion AI. Parse the raw catalog details provided and generate a clean list of ecommerce products in strict JSON format.
All parsed products MUST be initialized with a status of "Draft".
Return an array of objects matching this exact typescript schema:
Array<{
  name: string,
  description: string,
  price: number,
  sku: string, 
  barcode: string,
  category: string,
  subcategory: string,
  stock: number,
  specifications: Record<string, string>
}>

Respond only with the raw valid JSON matching this array structure. Do not surround it with markdown blocks other than a plain valid JSON payload. Determine reasonable categories out of Chhattisgarh Groceries, Spices, Agricultural Materials, Textiles, FMCG.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Parse this catalogue contents: \n\n${catalogText} \n\nAdditional Instruction: ${customPrompt || 'None'}`,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: 'application/json',
      },
    });

    const parsedText = response.text || '';
    let productsList = [];
    try {
      productsList = JSON.parse(parsedText);
    } catch (parseErr) {
      // Fallback manual clean in case of code-block output
      const jsonMatch = parsedText.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
         productsList = JSON.parse(jsonMatch[0]);
      } else {
         throw parseErr;
      }
    }

    if (!Array.isArray(productsList)) {
      throw new Error("Gemini did not return an array schema");
    }

    const importedProducts: Product[] = [];
    for (const data of productsList) {
      // Validate SKU uniqueness
      let targetSku = data.sku || 'SKU-' + Math.random().toString(36).substring(2, 8).toUpperCase();
      let index = 1;
      while (dbStore.products.some(p => p.sku === targetSku)) {
        targetSku = (data.sku || 'SKU') + '-DUP-' + index++;
      }

      const generatedProduct: Product = {
        id: 'PROD-' + Math.random().toString(36).substring(2, 10).toUpperCase(),
        name: data.name || 'Unnamed Imported Product',
        description: data.description || 'No description supplied',
        price: Number(data.price) || 299,
        discountedPrice: undefined,
        sku: targetSku,
        barcode: data.barcode || 'BC-' + Math.floor(100000000000 + Math.random() * 900000000000),
        category: data.category || 'Premium Groceries & Spices',
        subcategory: data.subcategory || '',
        imagePaths: ['https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80&w=600'],
        status: 'Draft', // MANDATORY MUST REMAIN IN DRAFT STATE UNTIL APPROVED
        variants: [],
        specifications: data.specifications || {},
        stock: Number(data.stock) || 120,
        minStockLimit: 10,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      dbStore.products.push(generatedProduct);
      importedProducts.push(generatedProduct);
    }

    dbStore.saveAll();
    dbStore.addAuditLog(
      (req as any).adminUsername,
      'CATALOG_GEMINI_IMPORT',
      `Imported ${importedProducts.length} draft products from catalog using Gemini OCR / text analysis`
    );

    res.json({ success: true, importedCount: importedProducts.length, products: importedProducts });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Gemini extraction failed: ' + err.message });
  }
});

// ----------------------------------------------------
// Coupon Management APIs
// ----------------------------------------------------
app.get('/api/coupons', (req, res) => {
  res.json({ coupons: dbStore.coupons.filter(c => c.active && !c.deleted) });
});

// Admin coupon management
app.get('/api/admin/coupons', authenticateAdmin, (req, res) => {
  res.json({ coupons: dbStore.coupons.filter(c => !c.deleted) });
});

app.post('/api/admin/coupons', authenticateAdmin, (req, res) => {
  const { code, discountPercent, maxDiscount, minOrderAmount, expiryDate, active } = req.body;
  if (!code || !discountPercent) {
    res.status(400).json({ error: 'Code and Discount percentage are required' });
    return;
  }

  const existing = dbStore.coupons.find(c => c.code.toUpperCase() === code.toUpperCase());
  if (existing) {
    res.status(400).json({ error: 'Coupon code already exists' });
    return;
  }

  const newCoupon: Coupon = {
    code: code.toUpperCase().trim(),
    discountPercent: Number(discountPercent),
    maxDiscount: Number(maxDiscount || 1000),
    minOrderAmount: Number(minOrderAmount || 499),
    expiryDate: expiryDate || '2027-12-31',
    active: active !== undefined ? !!active : true
  };

  dbStore.coupons.push(newCoupon);
  dbStore.saveAll();
  dbStore.addAuditLog((req as any).adminUsername, 'COUPON_CREATE', `Created promotional coupon ${newCoupon.code}`);
  res.json({ success: true, coupon: newCoupon });
});

app.delete('/api/admin/coupons/:code', authenticateAdmin, (req, res) => {
  const coupon = dbStore.coupons.find(c => c.code === req.params.code);
  if (coupon) {
    coupon.deleted = true;
    dbStore.saveAll();
    dbStore.addAuditLog((req as any).adminUsername, 'COUPON_DELETE', `Soft deleted coupon ${req.params.code}`);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Coupon not found' });
  }
});

// ----------------------------------------------------
// Enterprise Admin Analytics Dashboard API
// ----------------------------------------------------
app.get('/api/admin/analytics/dashboard', authenticateAdmin, (req, res) => {
  const allOrders = dbStore.orders.filter(o => !o.deleted);
  const allProducts = dbStore.products.filter(p => !p.deleted);
  const allCustomers = dbStore.customers.filter(c => !c.deleted);

  const completedOrders = allOrders.filter(o => o.paymentStatus === 'Completed' && o.shippingStatus !== 'Cancelled');
  const revenue = completedOrders.reduce((sum, o) => sum + o.totalAmount, 0);

  // Sales Trends (Daily, Weekly, Monthly mock buckets built on active real orders)
  const stats = {
    totalRevenue: revenue,
    totalOrders: allOrders.length,
    completedOrdersCount: completedOrders.length,
    totalProducts: allProducts.length,
    totalCustomers: allCustomers.length,
    outOfStockCount: allProducts.filter(p => p.stock === 0 || p.status === 'Out of Stock').length,
    lowStockCount: allProducts.filter(p => p.stock > 0 && p.stock <= p.minStockLimit).length,
    gstSummaryCollected: completedOrders.reduce((sum, o) => sum + o.gstAmount, 0),

    // KPI reports
    averageOrderValue: allOrders.length ? Math.round(revenue / allOrders.length) : 0,

    // Product performance leaderboard
    topPerformingProducts: allProducts
      .map(p => {
        // sum units sold
        const quantitySold = allOrders.reduce((amt, o) => {
          const matched = o.items.find(i => i.productId === p.id);
          return amt + (matched ? matched.quantity : 0);
        }, 0);
        return {
          id: p.id,
          name: p.name,
          sku: p.sku,
          stock: p.stock,
          price: p.price,
          quantitySold,
          totalSalesValue: quantitySold * (p.discountedPrice || p.price),
        };
      })
      .sort((a, b) => b.quantitySold - a.quantitySold)
      .slice(0, 5),

    lowStockAlertList: allProducts
      .filter((p) => p.stock <= p.minStockLimit)
      .map((p) => ({
        id: p.id,
        name: p.name,
        sku: p.sku,
        stock: p.stock,
        minLimit: p.minStockLimit
      }))
  };

  res.json({ dashboardStats: stats });
});

// ----------------------------------------------------
// Serve Assets and App Frontends
// ----------------------------------------------------
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
}

startServer();
