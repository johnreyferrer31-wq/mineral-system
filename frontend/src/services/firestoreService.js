import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  runTransaction,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../config/firebase';

const DEFAULT_SETTINGS = {
  station_name: 'AquaPure Mineral Water Refilling Station',
  station_phone: '+639171234567',
  station_address: '123 Crystal Spring Ave., Brgy. San Antonio, Makati City',
  operating_hours: 'Mon - Sun: 7:00 AM - 8:00 PM',
  delivery_fee: '20.00',
  free_delivery_threshold: '300.00',
  sms_enabled: '1',
};

const SEED_PRODUCTS = [
  {
    name: 'Purified Mineral Water Refill (5-Gallon)',
    slug: 'purified-mineral-water-refill-5-gallon',
    category: 'Refill',
    volume_label: '5 Gallons (18.9L)',
    description:
      '21-stage reverse osmosis and UV-sterilized purified mineral water refill for your clean 5-gallon container.',
    price: 35,
    stock_quantity: 120,
    low_stock_threshold: 20,
    image_url: 'gallon-round',
    is_available: true,
  },
  {
    name: 'Alkaline Mineral Water Refill (5-Gallon)',
    slug: 'alkaline-mineral-water-refill-5-gallon',
    category: 'Refill',
    volume_label: '5 Gallons (18.9L)',
    description:
      'pH-balanced 8.5+ alkaline mineral water enriched with essential electrolytes for daily hydration.',
    price: 50,
    stock_quantity: 85,
    low_stock_threshold: 15,
    image_url: 'gallon-alkaline',
    is_available: true,
  },
  {
    name: 'Slim Container with Faucet Refill (5-Gallon)',
    slug: 'slim-container-faucet-refill-5-gallon',
    category: 'Refill',
    volume_label: '5 Gallons (18.9L)',
    description:
      'Purified mineral water refill for slim-type rectangular containers with built-in dispenser faucet.',
    price: 35,
    stock_quantity: 95,
    low_stock_threshold: 20,
    image_url: 'gallon-slim',
    is_available: true,
  },
  {
    name: 'Brand New 5-Gallon Round Container + Water',
    slug: 'brand-new-5-gallon-round-container-water',
    category: 'New Container',
    volume_label: '5 Gallons (18.9L)',
    description:
      'Food-grade polycarbonate 5-gallon round dispenser bottle pre-filled with AquaPure purified mineral water.',
    price: 220,
    stock_quantity: 30,
    low_stock_threshold: 10,
    image_url: 'new-round',
    is_available: true,
  },
  {
    name: 'Brand New 5-Gallon Slim Container + Water',
    slug: 'brand-new-5-gallon-slim-container-water',
    category: 'New Container',
    volume_label: '5 Gallons (18.9L)',
    description:
      'BPA-free 5-gallon slim container with ergonomic handle and faucet, pre-filled with purified mineral water.',
    price: 240,
    stock_quantity: 12,
    low_stock_threshold: 10,
    image_url: 'new-slim',
    is_available: true,
  },
  {
    name: 'AquaPure Bottled Mineral Water (500ml x 24)',
    slug: 'aquapure-bottled-water-500ml-case',
    category: 'Bottled Water',
    volume_label: '24 x 500ml Case',
    description:
      'Convenient 500ml sealed mineral water bottles ideal for events, offices, and travel.',
    price: 280,
    stock_quantity: 45,
    low_stock_threshold: 10,
    image_url: 'bottled-case',
    is_available: true,
  },
];

const SEED_PROMOTIONS = [
  {
    code: 'AQUA10',
    description: '10% off on orders ₱150 and above',
    discount_type: 'percentage',
    discount_value: 10,
    min_order_amount: 150,
    expires_at: '2027-12-31T23:59:59',
    is_active: true,
  },
  {
    code: 'WELCOME20',
    description: '₱20 off your first water delivery',
    discount_type: 'fixed',
    discount_value: 20,
    min_order_amount: 100,
    expires_at: '2027-12-31T23:59:59',
    is_active: true,
  },
  {
    code: 'BULK50',
    description: '₱50 off on bulk orders ₱500+',
    discount_type: 'fixed',
    discount_value: 50,
    min_order_amount: 500,
    expires_at: '2027-12-31T23:59:59',
    is_active: true,
  },
];

function ensureDb() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase is not configured. Add your Firebase credentials to frontend/.env.');
  }
  return db;
}

function sortByDateDesc(list, field = 'created_at') {
  return [...list].sort((a, b) => String(b[field] || '').localeCompare(String(a[field] || '')));
}

export async function seedInitialDataIfEmpty() {
  const firestore = ensureDb();
  const prodSnap = await getDocs(collection(firestore, 'products'));
  if (prodSnap.empty) {
    const now = new Date().toISOString();
    for (const p of SEED_PRODUCTS) {
      await addDoc(collection(firestore, 'products'), { ...p, created_at: now });
    }
  }

  const promoSnap = await getDocs(collection(firestore, 'promotions'));
  if (promoSnap.empty) {
    const now = new Date().toISOString();
    for (const pr of SEED_PROMOTIONS) {
      await addDoc(collection(firestore, 'promotions'), { ...pr, created_at: now });
    }
  }

  const settingsRef = doc(firestore, 'station_settings', 'default');
  const settingsSnap = await getDoc(settingsRef);
  if (!settingsSnap.exists()) {
    await setDoc(settingsRef, DEFAULT_SETTINGS);
  }
}

// ---------------- PRODUCTS ----------------
export async function getProducts({ category = 'All', search = '', includeUnavailable = false } = {}) {
  const firestore = ensureDb();
  const snap = await getDocs(collection(firestore, 'products'));
  let list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  if (!includeUnavailable) {
    list = list.filter((p) => p.is_available !== false);
  }
  if (category && category !== 'All') {
    list = list.filter((p) => p.category === category);
  }
  if (search.trim()) {
    const q = search.trim().toLowerCase();
    list = list.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q) ||
        p.volume_label?.toLowerCase().includes(q)
    );
  }
  return list.sort((a, b) => String(a.name).localeCompare(String(b.name)));
}

export async function getProductById(id) {
  const firestore = ensureDb();
  const snap = await getDoc(doc(firestore, 'products', id));
  if (!snap.exists()) throw new Error('Product not found.');
  return { id: snap.id, ...snap.data() };
}

export async function createProduct(data, adminId = null) {
  const firestore = ensureDb();
  const now = new Date().toISOString();
  const stock = Math.max(0, Number(data.stock_quantity || 0));
  const payload = {
    name: data.name.trim(),
    slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
    category: data.category || 'Refill',
    volume_label: data.volume_label || '5 Gallons (18.9L)',
    description: data.description.trim(),
    price: Number(data.price),
    stock_quantity: stock,
    low_stock_threshold: Math.max(0, Number(data.low_stock_threshold || 15)),
    image_url: data.image_url || 'gallon-round',
    is_available: Boolean(data.is_available),
    created_at: now,
  };
  const ref = await addDoc(collection(firestore, 'products'), payload);
  if (stock > 0) {
    await addDoc(collection(firestore, 'inventory_movements'), {
      product_id: ref.id,
      product_name: payload.name,
      movement_type: 'stock_in',
      quantity_change: stock,
      previous_stock: 0,
      new_stock: stock,
      reason: 'Initial stock on product creation',
      created_by: adminId,
      created_at: now,
    });
  }
  return { id: ref.id, ...payload };
}

export async function updateProduct(id, data) {
  const firestore = ensureDb();
  await updateDoc(doc(firestore, 'products', id), {
    name: data.name.trim(),
    category: data.category,
    volume_label: data.volume_label,
    description: data.description.trim(),
    price: Number(data.price),
    low_stock_threshold: Math.max(0, Number(data.low_stock_threshold || 15)),
    image_url: data.image_url || 'gallon-round',
    is_available: Boolean(data.is_available),
    updated_at: new Date().toISOString(),
  });
}

export async function deleteProduct(id) {
  const firestore = ensureDb();
  await deleteDoc(doc(firestore, 'products', id));
}

// ---------------- ADDRESSES ----------------
export async function getUserAddresses(userId) {
  const firestore = ensureDb();
  const q = query(collection(firestore, 'customer_addresses'), where('user_id', '==', userId));
  const snap = await getDocs(q);
  return snap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .sort((a, b) => Number(Boolean(b.is_default)) - Number(Boolean(a.is_default)));
}

export async function addUserAddress(userId, addr) {
  const firestore = ensureDb();
  if (addr.is_default) {
    const existing = await getUserAddresses(userId);
    for (const a of existing) {
      if (a.is_default) {
        await updateDoc(doc(firestore, 'customer_addresses', a.id), { is_default: false });
      }
    }
  }
  const payload = {
    user_id: userId,
    label: addr.label || 'Home',
    street_address: addr.street_address.trim(),
    barangay: addr.barangay.trim(),
    city: addr.city.trim(),
    landmark: addr.landmark?.trim() || '',
    is_default: Boolean(addr.is_default),
    created_at: new Date().toISOString(),
  };
  const ref = await addDoc(collection(firestore, 'customer_addresses'), payload);
  return { id: ref.id, ...payload };
}

export async function deleteUserAddress(id) {
  const firestore = ensureDb();
  await deleteDoc(doc(firestore, 'customer_addresses', id));
}

// ---------------- PROMOTIONS ----------------
export async function getPromotions(activeOnly = false) {
  const firestore = ensureDb();
  const snap = await getDocs(collection(firestore, 'promotions'));
  let list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  if (activeOnly) {
    const now = Date.now();
    list = list.filter(
      (p) => p.is_active && (!p.expires_at || new Date(p.expires_at).getTime() >= now)
    );
  }
  return sortByDateDesc(list);
}

export async function validatePromoCode(code, subtotal) {
  const promos = await getPromotions(false);
  const upper = code.trim().toUpperCase();
  const promo = promos.find((p) => String(p.code).toUpperCase() === upper);
  if (!promo || !promo.is_active) {
    throw new Error('Invalid or inactive promotional code.');
  }
  if (promo.expires_at && new Date(promo.expires_at).getTime() < Date.now()) {
    throw new Error('This promotional code has expired.');
  }
  if (subtotal < Number(promo.min_order_amount || 0)) {
    throw new Error(
      `Minimum order amount of ₱${Number(promo.min_order_amount).toFixed(2)} is required for this code.`
    );
  }
  const discount =
    promo.discount_type === 'percentage'
      ? Math.round(subtotal * (Number(promo.discount_value) / 100) * 100) / 100
      : Number(promo.discount_value);
  return {
    promotion: promo,
    discount_amount: Math.min(discount, subtotal),
  };
}

export async function savePromotion(data, editingId = null) {
  const firestore = ensureDb();
  const payload = {
    code: data.code.trim().toUpperCase(),
    description: data.description.trim(),
    discount_type: data.discount_type === 'fixed' ? 'fixed' : 'percentage',
    discount_value: Number(data.discount_value),
    min_order_amount: Math.max(0, Number(data.min_order_amount || 0)),
    expires_at: data.expires_at || '',
    is_active: Boolean(data.is_active),
  };
  if (editingId) {
    await updateDoc(doc(firestore, 'promotions', editingId), payload);
  } else {
    await addDoc(collection(firestore, 'promotions'), {
      ...payload,
      created_at: new Date().toISOString(),
    });
  }
}

export async function togglePromotionStatus(id, isActive) {
  const firestore = ensureDb();
  await updateDoc(doc(firestore, 'promotions', id), { is_active: Boolean(isActive) });
}

export async function deletePromotion(id) {
  const firestore = ensureDb();
  await deleteDoc(doc(firestore, 'promotions', id));
}

// ---------------- SETTINGS ----------------
export async function getStationSettings() {
  const firestore = ensureDb();
  const snap = await getDoc(doc(firestore, 'station_settings', 'default'));
  return snap.exists() ? { ...DEFAULT_SETTINGS, ...snap.data() } : DEFAULT_SETTINGS;
}

export async function updateStationSettings(data) {
  const firestore = ensureDb();
  await setDoc(doc(firestore, 'station_settings', 'default'), data, { merge: true });
}

// ---------------- ORDERS ----------------
const STOCK_DEDUCT_STATUSES = [
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Ready for Pickup',
  'Completed',
];

const SMS_NOTIFY_STATUSES = [
  'Confirmed',
  'Preparing',
  'Out for Delivery',
  'Delivered',
  'Ready for Pickup',
  'Completed',
];

function buildSmsText(orderNumber, status) {
  switch (status) {
    case 'Confirmed':
      return `AquaPure: Your order ${orderNumber} has been CONFIRMED. Clean Water, Delivered to Your Door!`;
    case 'Preparing':
      return `AquaPure: Your order ${orderNumber} is now being PREPARED and sanitized at our station.`;
    case 'Out for Delivery':
      return `AquaPure: Our rider is OUT FOR DELIVERY with your order ${orderNumber}. Please prepare cash payment.`;
    case 'Delivered':
      return `AquaPure: Your order ${orderNumber} has been DELIVERED. Please confirm receipt in your AquaPure account.`;
    case 'Ready for Pickup':
      return `AquaPure: Good news! Order ${orderNumber} is now READY FOR PICKUP at our station.`;
    case 'Completed':
      return `AquaPure: Order ${orderNumber} is COMPLETED. Thank you for choosing AquaPure!`;
    default:
      return `AquaPure: Order ${orderNumber} status updated to ${status}.`;
  }
}

export async function createOrder(user, payload) {
  const firestore = ensureDb();
  const items = payload.items || [];
  if (!items.length) throw new Error('Your cart is empty.');

  const resolvedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const product = await getProductById(item.product_id);
    const qty = Number(item.quantity || 0);
    if (!product.is_available) {
      throw new Error(`${product.name} is no longer available.`);
    }
    if (Number(product.stock_quantity) < qty) {
      throw new Error(
        `Insufficient stock for ${product.name}. Available: ${product.stock_quantity}.`
      );
    }
    const lineTotal = Math.round(Number(product.price) * qty * 100) / 100;
    subtotal += lineTotal;
    resolvedItems.push({
      id: `${product.id}`,
      product_id: product.id,
      product_name: product.name,
      unit_price: Number(product.price),
      quantity: qty,
      line_total: lineTotal,
    });
  }

  let discountAmount = 0;
  let promoId = null;
  let appliedCode = null;
  if (payload.promo_code) {
    const res = await validatePromoCode(payload.promo_code, subtotal);
    discountAmount = res.discount_amount;
    promoId = res.promotion.id;
    appliedCode = res.promotion.code;
  }

  const settings = await getStationSettings();
  let deliveryFee = 0;
  if (payload.fulfillment_type === 'delivery') {
    const fee = Number(settings.delivery_fee ?? 20);
    const threshold = Number(settings.free_delivery_threshold ?? 300);
    deliveryFee = subtotal >= threshold ? 0 : fee;
  }

  const totalAmount = Math.max(0, Math.round((subtotal - discountAmount + deliveryFee) * 100) / 100);
  const now = new Date();
  const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  const orderNumber = `AQP-${datePart}-${randPart}`;
  const nowIso = now.toISOString();

  const orderDoc = {
    order_number: orderNumber,
    user_id: user.id,
    customer_name: user.full_name || payload.contact_name || user.email || 'Customer',
    customer_email: user.email || '',
    fulfillment_type: payload.fulfillment_type === 'pickup' ? 'pickup' : 'delivery',
    delivery_address: payload.fulfillment_type === 'delivery' ? payload.delivery_address : null,
    contact_name: payload.contact_name || user.full_name || 'Customer',
    contact_phone: payload.contact_phone || user.phone || '',
    notes: payload.notes || '',
    payment_method: 'cash',
    promotion_id: promoId,
    promo_code: appliedCode,
    subtotal,
    discount_amount: discountAmount,
    delivery_fee: deliveryFee,
    total_amount: totalAmount,
    status: 'Pending',
    inventory_deducted: false,
    has_feedback: false,
    items: resolvedItems,
    status_history: [
      {
        id: '1',
        status: 'Pending',
        remarks: 'Order placed by customer (Cash payment).',
        changed_by: user.id,
        created_at: nowIso,
      },
    ],
    created_at: nowIso,
    updated_at: nowIso,
  };

  const ref = await addDoc(collection(firestore, 'orders'), orderDoc);
  return { id: ref.id, ...orderDoc };
}

export async function getOrders({ userId = null, status = 'All', fulfillmentType = 'All', search = '' } = {}) {
  const firestore = ensureDb();
  const q = userId
    ? query(collection(firestore, 'orders'), where('user_id', '==', userId))
    : collection(firestore, 'orders');
  const snap = await getDocs(q);
  let list = snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  if (status && status !== 'All') {
    list = list.filter((o) => o.status === status);
  }
  if (fulfillmentType && fulfillmentType !== 'All') {
    list = list.filter((o) => o.fulfillment_type === fulfillmentType);
  }
  if (search.trim()) {
    const s = search.trim().toLowerCase();
    list = list.filter(
      (o) =>
        o.order_number?.toLowerCase().includes(s) ||
        o.contact_name?.toLowerCase().includes(s) ||
        o.contact_phone?.toLowerCase().includes(s)
    );
  }
  return sortByDateDesc(list);
}

export async function trackOrderByNumber(orderNumber, { userId, isAdmin = false } = {}) {
  const firestore = ensureDb();
  const constraints = [where('order_number', '==', orderNumber.trim().toUpperCase())];
  if (!isAdmin) {
    if (!userId) throw new Error('Sign in to track your order.');
    constraints.push(where('user_id', '==', userId));
  }
  const q = query(collection(firestore, 'orders'), ...constraints);
  const snap = await getDocs(q);
  if (snap.empty) {
    throw new Error(`Order ${orderNumber} not found.`);
  }
  const d = snap.docs[0];
  return { id: d.id, ...d.data() };
}

export async function updateOrderStatus(orderId, newStatus, remarks = '', actorId = null) {
  const firestore = ensureDb();
  const orderRef = doc(firestore, 'orders', orderId);
  const nowIso = new Date().toISOString();

  const updatedOrder = await runTransaction(firestore, async (tx) => {
    const orderSnap = await tx.get(orderRef);
    if (!orderSnap.exists()) throw new Error('Order not found.');
    const order = orderSnap.data();

    const shouldDeduct = STOCK_DEDUCT_STATUSES.includes(newStatus) && !order.inventory_deducted;
    const shouldRestore =
      (newStatus === 'Cancelled' || newStatus === 'Rejected') && order.inventory_deducted;

    let nextDeducted = Boolean(order.inventory_deducted);
    const movementsToLog = [];

    if (shouldDeduct || shouldRestore) {
      // Aggregate quantities per product_id and execute ALL reads before ANY writes
      const qtyByProduct = {};
      for (const item of order.items || []) {
        qtyByProduct[item.product_id] =
          (qtyByProduct[item.product_id] || 0) + Number(item.quantity || 0);
      }

      const productUpdates = [];
      for (const [productId, totalQty] of Object.entries(qtyByProduct)) {
        const prodRef = doc(firestore, 'products', productId);
        const prodSnap = await tx.get(prodRef);
        if (!prodSnap.exists()) continue;
        const prod = prodSnap.data();
        const prevStock = Number(prod.stock_quantity || 0);
        const delta = shouldDeduct ? -totalQty : totalQty;
        const nextStock = prevStock + delta;
        if (nextStock < 0) {
          throw new Error(`Insufficient stock for ${prod.name}. Available: ${prevStock}.`);
        }
        productUpdates.push({ prodRef, productId, prod, prevStock, delta, nextStock });
      }

      // Now execute all product writes
      for (const u of productUpdates) {
        tx.update(u.prodRef, { stock_quantity: u.nextStock });
        movementsToLog.push({
          product_id: u.productId,
          product_name: u.prod.name,
          movement_type: shouldDeduct ? 'order_deduction' : 'order_restoration',
          quantity_change: u.delta,
          previous_stock: u.prevStock,
          new_stock: u.nextStock,
          reference_order_id: orderId,
          order_number: order.order_number,
          reason: `Order ${order.order_number} ${newStatus}`,
          created_by: actorId,
          created_at: nowIso,
        });
      }
      nextDeducted = shouldDeduct;
    }

    const nextHistory = [
      ...(order.status_history || []),
      {
        id: String(Date.now()),
        status: newStatus,
        remarks: remarks || `Status updated to ${newStatus}.`,
        changed_by: actorId,
        created_at: nowIso,
      },
    ];

    tx.update(orderRef, {
      status: newStatus,
      inventory_deducted: nextDeducted,
      status_history: nextHistory,
      updated_at: nowIso,
    });

    return {
      order: { id: orderId, ...order, status: newStatus, inventory_deducted: nextDeducted },
      movementsToLog,
    };
  });

  for (const m of updatedOrder.movementsToLog) {
    await addDoc(collection(firestore, 'inventory_movements'), m);
  }

  let smsStatus = null;
  if (SMS_NOTIFY_STATUSES.includes(newStatus)) {
    const settings = await getStationSettings();
    if (settings.sms_enabled !== '0') {
      const msg = buildSmsText(updatedOrder.order.order_number, newStatus);
      await addDoc(collection(firestore, 'notification_logs'), {
        order_id: orderId,
        order_number: updatedOrder.order.order_number,
        user_id: updatedOrder.order.user_id,
        recipient_phone: updatedOrder.order.contact_phone,
        event_type: newStatus,
        message: msg,
        status: 'simulated',
        provider_response: 'Logged in Firestore (configure Cloud Function for live SMS gateway).',
        created_at: nowIso,
      });
      smsStatus = 'simulated';
    }
  }

  return { ...updatedOrder.order, sms_notification: smsStatus ? { status: smsStatus } : null };
}

export async function cancelCustomerOrder(orderId, userId) {
  const firestore = ensureDb();
  const orderSnap = await getDoc(doc(firestore, 'orders', orderId));
  if (!orderSnap.exists()) throw new Error('Order not found.');
  const order = orderSnap.data();
  if (order.user_id !== userId) throw new Error('Access denied.');
  if (order.status !== 'Pending') throw new Error('Only Pending orders can be cancelled.');
  return updateOrderStatus(orderId, 'Cancelled', 'Cancelled by customer.', userId);
}

export async function confirmOrderReceived(orderId, userId) {
  const firestore = ensureDb();
  const orderRef = doc(firestore, 'orders', orderId);
  const orderSnap = await getDoc(orderRef);
  if (!orderSnap.exists()) throw new Error('Order not found.');
  const order = orderSnap.data();
  if (order.user_id !== userId) throw new Error('Access denied.');

  const allowedStatuses = ['Delivered', 'Ready for Pickup', 'Completed'];
  if (!allowedStatuses.includes(order.status)) {
    throw new Error('Only Delivered, Ready for Pickup, or Completed orders can be confirmed as received.');
  }
  if (order.received_confirmed) {
    return { id: orderId, ...order };
  }

  const nowIso = new Date().toISOString();
  if (order.status !== 'Completed') {
    await updateOrderStatus(orderId, 'Completed', 'Customer confirmed order received.', userId);
    await updateDoc(orderRef, {
      received_confirmed: true,
      received_at: nowIso,
      updated_at: nowIso,
    });
  } else {
    const nextHistory = [
      ...(order.status_history || []),
      {
        id: String(Date.now()),
        status: 'Completed',
        remarks: 'Customer confirmed order received.',
        changed_by: userId,
        created_at: nowIso,
      },
    ];
    await updateDoc(orderRef, {
      received_confirmed: true,
      received_at: nowIso,
      status_history: nextHistory,
      updated_at: nowIso,
    });
  }

  await addDoc(collection(firestore, 'notification_logs'), {
    order_id: orderId,
    order_number: order.order_number,
    user_id: userId,
    recipient_phone: order.contact_phone || '',
    event_type: 'Customer Confirmed Receipt',
    message: `Customer ${order.contact_name || order.customer_name || ''} confirmed receipt of order ${order.order_number}.`,
    status: 'sent',
    provider_response: 'Recorded in AquaPure Admin Dashboard.',
    created_at: nowIso,
  });

  const updatedSnap = await getDoc(orderRef);
  return { id: updatedSnap.id, ...updatedSnap.data() };
}

export async function reportOrderConcern(orderId, userId, concernMessage) {
  const firestore = ensureDb();
  const trimmed = String(concernMessage || '').trim();
  if (!trimmed) {
    throw new Error('Please describe your concern before submitting.');
  }

  const orderRef = doc(firestore, 'orders', orderId);
  const orderSnap = await getDoc(orderRef);
  if (!orderSnap.exists()) throw new Error('Order not found.');
  const order = orderSnap.data();
  if (order.user_id !== userId) throw new Error('Access denied.');

  const nowIso = new Date().toISOString();
  const nextHistory = [
    ...(order.status_history || []),
    {
      id: String(Date.now()),
      status: order.status,
      remarks: `Customer reported a concern: ${trimmed}`,
      changed_by: userId,
      created_at: nowIso,
    },
  ];

  await updateDoc(orderRef, {
    has_concern: true,
    concern_message: trimmed,
    concern_status: 'Open',
    concern_reported_at: nowIso,
    status_history: nextHistory,
    updated_at: nowIso,
  });

  await addDoc(collection(firestore, 'notification_logs'), {
    order_id: orderId,
    order_number: order.order_number,
    user_id: userId,
    recipient_phone: order.contact_phone || '',
    event_type: 'Order Concern Reported',
    message: `Concern for order ${order.order_number} from ${order.contact_name || order.customer_name || 'Customer'}: ${trimmed}`,
    status: 'sent',
    provider_response: 'Recorded in AquaPure Admin Dashboard.',
    created_at: nowIso,
  });

  const updatedSnap = await getDoc(orderRef);
  return { id: updatedSnap.id, ...updatedSnap.data() };
}

export async function resolveOrderConcern(orderId, adminId) {
  const firestore = ensureDb();
  const orderRef = doc(firestore, 'orders', orderId);
  const orderSnap = await getDoc(orderRef);
  if (!orderSnap.exists()) throw new Error('Order not found.');
  const order = orderSnap.data();

  const nowIso = new Date().toISOString();
  const nextHistory = [
    ...(order.status_history || []),
    {
      id: String(Date.now()),
      status: order.status,
      remarks: 'Admin marked customer concern as Resolved.',
      changed_by: adminId || null,
      created_at: nowIso,
    },
  ];

  await updateDoc(orderRef, {
    concern_status: 'Resolved',
    concern_resolved_at: nowIso,
    status_history: nextHistory,
    updated_at: nowIso,
  });

  const updatedSnap = await getDoc(orderRef);
  return { id: updatedSnap.id, ...updatedSnap.data() };
}

// ---------------- INVENTORY ----------------
export async function getInventoryData() {
  const products = await getProducts({ includeUnavailable: true });
  const enriched = products
    .map((p) => ({
      ...p,
      is_low_stock: Number(p.stock_quantity) <= Number(p.low_stock_threshold),
    }))
    .sort((a, b) => Number(b.is_low_stock) - Number(a.is_low_stock));

  const movSnap = await getDocs(collection(ensureDb(), 'inventory_movements'));
  const movements = sortByDateDesc(movSnap.docs.map((d) => ({ id: d.id, ...d.data() }))).slice(0, 100);

  return { products: enriched, movements };
}

export async function adjustInventoryStock({ product_id, movement_type, quantity, reason, actorId }) {
  const firestore = ensureDb();
  const prodRef = doc(firestore, 'products', product_id);
  const qty = Number(quantity);
  const delta = movement_type === 'stock_out' ? -qty : qty;
  const nowIso = new Date().toISOString();

  const movement = await runTransaction(firestore, async (tx) => {
    const snap = await tx.get(prodRef);
    if (!snap.exists()) throw new Error('Product not found.');
    const prod = snap.data();
    const prev = Number(prod.stock_quantity || 0);
    const next = prev + delta;
    if (next < 0) throw new Error(`Insufficient stock for ${prod.name}. Available: ${prev}.`);
    tx.update(prodRef, { stock_quantity: next });
    return {
      product_id,
      product_name: prod.name,
      movement_type,
      quantity_change: delta,
      previous_stock: prev,
      new_stock: next,
      reason: reason || (movement_type === 'stock_in' ? 'Manual stock-in' : 'Manual stock-out'),
      created_by: actorId || null,
      created_at: nowIso,
    };
  });

  await addDoc(collection(firestore, 'inventory_movements'), movement);
}

// ---------------- CUSTOMERS ----------------
export async function getCustomers(search = '') {
  const firestore = ensureDb();
  const custSnap = await getDocs(collection(firestore, 'customers'));
  const ordersSnap = await getDocs(collection(firestore, 'orders'));
  const orders = ordersSnap.docs.map((d) => d.data());

  let list = custSnap.docs.map((d) => {
    const u = d.data();
    const userOrders = orders.filter((o) => o.user_id === d.id);
    const totalSpent = userOrders
      .filter((o) => o.status === 'Completed')
      .reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    return {
      id: d.id,
      ...u,
      total_orders: userOrders.length,
      total_spent: totalSpent,
    };
  });

  if (search.trim()) {
    const s = search.trim().toLowerCase();
    list = list.filter(
      (c) =>
        c.full_name?.toLowerCase().includes(s) ||
        c.email?.toLowerCase().includes(s) ||
        c.phone?.toLowerCase().includes(s)
    );
  }
  return sortByDateDesc(list);
}

export async function toggleCustomerStatus(customerId, isActive) {
  const firestore = ensureDb();
  await updateDoc(doc(firestore, 'customers', customerId), { is_active: Boolean(isActive) });
}

// ---------------- FEEDBACK ----------------
export async function getFeedbackList(ratingFilter = '') {
  const firestore = ensureDb();
  const snap = await getDocs(collection(firestore, 'feedback'));
  let items = sortByDateDesc(snap.docs.map((d) => ({ id: d.id, ...d.data() })));

  const totalReviews = items.length;
  const avg =
    totalReviews > 0
      ? Math.round((items.reduce((s, r) => s + Number(r.rating || 0), 0) / totalReviews) * 10) / 10
      : 0;

  if (ratingFilter) {
    items = items.filter((i) => Number(i.rating) === Number(ratingFilter));
  }

  return {
    items,
    stats: { average_rating: avg, total_reviews: totalReviews },
  };
}

export async function submitFeedback({ user, orderId, rating, comment }) {
  const firestore = ensureDb();
  let orderNumber = null;
  if (orderId) {
    const orderSnap = await getDoc(doc(firestore, 'orders', orderId));
    if (!orderSnap.exists()) throw new Error('Selected order not found.');
    const ord = orderSnap.data();
    if (ord.user_id !== user.id) throw new Error('Access denied.');
    if (ord.status !== 'Completed') throw new Error('You can only rate completed orders.');
    if (ord.has_feedback) throw new Error('Feedback already submitted for this order.');
    orderNumber = ord.order_number;
    await updateDoc(doc(firestore, 'orders', orderId), { has_feedback: true });
  }

  await addDoc(collection(firestore, 'feedback'), {
    user_id: user.id,
    customer_name: user.full_name || user.email || 'AquaPure Customer',
    order_id: orderId || null,
    order_number: orderNumber,
    rating: Number(rating),
    comment: comment.trim(),
    admin_reply: '',
    created_at: new Date().toISOString(),
  });
}

export async function replyFeedback(feedbackId, adminReply) {
  const firestore = ensureDb();
  await updateDoc(doc(firestore, 'feedback', feedbackId), { admin_reply: adminReply.trim() });
}

// ---------------- NOTIFICATIONS ----------------
export async function getNotificationLogs(statusFilter = 'All') {
  const firestore = ensureDb();
  const snap = await getDocs(collection(firestore, 'notification_logs'));
  let logs = sortByDateDesc(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
  if (statusFilter && statusFilter !== 'All') {
    logs = logs.filter((l) => l.status === statusFilter);
  }
  return logs.slice(0, 100);
}

export async function sendTestSms({ phone, message, adminId }) {
  const firestore = ensureDb();
  const entry = {
    order_id: null,
    order_number: null,
    user_id: adminId || null,
    recipient_phone: phone.trim(),
    event_type: 'Test',
    message: message.trim(),
    status: 'simulated',
    provider_response: 'Logged in Firestore (configure Cloud Function for live SMS gateway).',
    created_at: new Date().toISOString(),
  };
  await addDoc(collection(firestore, 'notification_logs'), entry);
  return entry;
}

// ---------------- REPORTS & DASHBOARD ----------------
export async function getDashboardReport() {
  const [orders, products, customers] = await Promise.all([
    getOrders(),
    getProducts({ includeUnavailable: true }),
    getCustomers(),
  ]);

  const completedOrders = orders.filter((o) => o.status === 'Completed');
  const totalSales = completedOrders.reduce((s, o) => s + Number(o.total_amount || 0), 0);
  const pendingOrders = orders.filter((o) => o.status === 'Pending').length;
  const availableInventory = products.reduce((s, p) => s + Number(p.stock_quantity || 0), 0);
  const lowStockProducts = products.filter(
    (p) => Number(p.stock_quantity) <= Number(p.low_stock_threshold)
  );

  // 7-day trend
  const trendMap = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    trendMap[key] = { date_label: key, revenue: 0, orders: 0 };
  }
  for (const o of orders) {
    const key = String(o.created_at || '').slice(0, 10);
    if (trendMap[key]) {
      trendMap[key].orders += 1;
      if (o.status !== 'Cancelled' && o.status !== 'Rejected') {
        trendMap[key].revenue += Number(o.total_amount || 0);
      }
    }
  }

  return {
    kpis: {
      total_sales: totalSales,
      completed_orders: completedOrders.length,
      total_orders: orders.length,
      pending_orders: pendingOrders,
      total_customers: customers.length,
      available_inventory: availableInventory,
      low_stock_count: lowStockProducts.length,
    },
    low_stock_products: lowStockProducts,
    recent_orders: orders.slice(0, 6),
    revenue_trend: Object.values(trendMap),
  };
}

export async function getSalesReport(period = 'daily') {
  const orders = await getOrders();
  const buckets = {};
  const productTotals = {};

  for (const o of orders) {
    const d = new Date(o.created_at || Date.now());
    let key = String(o.created_at || '').slice(0, 10);
    if (period === 'monthly') {
      key = key.slice(0, 7);
    } else if (period === 'weekly') {
      const firstJan = new Date(d.getFullYear(), 0, 1);
      const weekNum = Math.ceil(((d - firstJan) / 86400000 + firstJan.getDay() + 1) / 7);
      key = `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`;
    }

    if (!buckets[key]) {
      buckets[key] = {
        period_label: key,
        total_orders: 0,
        completed_orders: 0,
        completed_sales: 0,
        gross_orders_value: 0,
        total_discounts: 0,
      };
    }

    buckets[key].total_orders += 1;
    buckets[key].total_discounts += Number(o.discount_amount || 0);
    if (o.status === 'Completed') {
      buckets[key].completed_orders += 1;
      buckets[key].completed_sales += Number(o.total_amount || 0);
    }
    if (o.status !== 'Cancelled' && o.status !== 'Rejected') {
      buckets[key].gross_orders_value += Number(o.total_amount || 0);
      for (const it of o.items || []) {
        if (!productTotals[it.product_name]) {
          productTotals[it.product_name] = {
            product_name: it.product_name,
            units_sold: 0,
            revenue: 0,
          };
        }
        productTotals[it.product_name].units_sold += Number(it.quantity || 0);
        productTotals[it.product_name].revenue += Number(it.line_total || 0);
      }
    }
  }

  const series = Object.values(buckets).sort((a, b) =>
    a.period_label.localeCompare(b.period_label)
  );
  const topProducts = Object.values(productTotals)
    .sort((a, b) => b.units_sold - a.units_sold)
    .slice(0, 6);

  return { period, series, top_products: topProducts };
}
