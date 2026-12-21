import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Truck, Store, Tag, Banknote, CheckCircle2, MapPin } from 'lucide-react';
import {
  getUserAddresses,
  getStationSettings,
  validatePromoCode,
  createOrder,
} from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { formatCurrency } from '../../utils/format';

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, subtotal, clearCart } = useCart();
  const navigate = useNavigate();

  const [fulfillmentType, setFulfillmentType] = useState('delivery');
  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [manualAddress, setManualAddress] = useState('');
  const [contactName, setContactName] = useState(user?.full_name || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');
  const [notes, setNotes] = useState('');

  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoError, setPromoError] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);

  const [deliverySettings, setDeliverySettings] = useState({ fee: 20, freeThreshold: 300 });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setContactName((prev) => prev || user.full_name || '');
      setContactPhone((prev) => prev || user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    let active = true;
    async function loadCheckoutData() {
      if (!user?.id) return;
      try {
        const [addrList, s] = await Promise.all([
          getUserAddresses(user.id),
          getStationSettings(),
        ]);
        if (!active) return;
        setAddresses(addrList);
        const def = addrList.find((a) => Boolean(a.is_default)) || addrList[0];
        if (def) {
          setSelectedAddressId(String(def.id));
        }
        setDeliverySettings({
          fee: Number(s.delivery_fee ?? 20),
          freeThreshold: Number(s.free_delivery_threshold ?? 300),
        });
      } catch {
        // Fallback defaults
      }
    }
    loadCheckoutData();
    return () => {
      active = false;
    };
  }, [user?.id]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <div className="card p-10">
          <h1 className="text-2xl font-bold text-[#064B7A]">No items to checkout</h1>
          <p className="mt-2 text-sm text-slate-600">Add mineral water products to your cart first.</p>
          <Link to="/products" className="btn-primary mt-6">
            Browse Products
          </Link>
        </div>
      </div>
    );
  }

  const deliveryFee =
    fulfillmentType === 'pickup'
      ? 0
      : subtotal >= deliverySettings.freeThreshold
      ? 0
      : deliverySettings.fee;

  const discountAmount = appliedPromo ? Number(appliedPromo.discount_amount || 0) : 0;
  const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

  const handleApplyPromo = async () => {
    setPromoError('');
    if (!promoCode.trim()) {
      setPromoError('Enter a promo code first.');
      return;
    }
    setPromoLoading(true);
    try {
      const data = await validatePromoCode(promoCode.trim(), subtotal);
      setAppliedPromo(data);
    } catch (err) {
      setAppliedPromo(null);
      setPromoError(err.message);
    } finally {
      setPromoLoading(false);
    }
  };

  const resolveAddressString = () => {
    if (fulfillmentType === 'pickup') return '';
    if (selectedAddressId && selectedAddressId !== 'manual') {
      const found = addresses.find((a) => String(a.id) === selectedAddressId);
      if (found) {
        return `${found.street_address}, ${found.barangay}, ${found.city}${
          found.landmark ? ` (${found.landmark})` : ''
        }`;
      }
    }
    return manualAddress.trim();
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    setError('');

    const resolvedAddress = resolveAddressString();
    if (fulfillmentType === 'delivery' && !resolvedAddress) {
      setError('Please select or enter a delivery address.');
      return;
    }
    if (!contactName.trim() || !contactPhone.trim()) {
      setError('Please provide your contact name and phone number.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await createOrder(user, {
        fulfillment_type: fulfillmentType,
        delivery_address: resolvedAddress,
        contact_name: contactName.trim(),
        contact_phone: contactPhone.trim(),
        notes: notes.trim(),
        promo_code: appliedPromo?.promotion?.code || '',
        items: items.map((i) => ({
          product_id: i.product_id,
          quantity: i.quantity,
        })),
      });
      clearCart();
      navigate(`/track/${created.order_number}`, { state: { justPlaced: true } });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <h1 className="text-3xl font-extrabold text-[#064B7A]">Checkout</h1>
      <p className="mt-1 text-sm text-slate-600">
        Choose delivery or store pickup and confirm your cash order.
      </p>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handlePlaceOrder} className="mt-8 grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Fulfillment Type */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-slate-900">1. Fulfillment Method</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setFulfillmentType('delivery')}
                className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                  fulfillmentType === 'delivery'
                    ? 'border-[#0875B9] bg-[#EAF6FF]/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Truck className="mt-0.5 h-5 w-5 text-[#0875B9]" />
                <div>
                  <p className="font-bold text-slate-900">Doorstep Delivery</p>
                  <p className="text-xs text-slate-600">
                    {subtotal >= deliverySettings.freeThreshold
                      ? 'Free delivery unlocked!'
                      : `₱${deliverySettings.fee.toFixed(2)} fee (Free over ₱${deliverySettings.freeThreshold})`}
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setFulfillmentType('pickup')}
                className={`flex items-start gap-3 rounded-2xl border-2 p-4 text-left transition-all ${
                  fulfillmentType === 'pickup'
                    ? 'border-[#0875B9] bg-[#EAF6FF]/60'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Store className="mt-0.5 h-5 w-5 text-[#0875B9]" />
                <div>
                  <p className="font-bold text-slate-900">Store Pickup</p>
                  <p className="text-xs text-slate-600">
                    Pick up at AquaPure Station — Zero delivery fee
                  </p>
                </div>
              </button>
            </div>
          </div>

          {/* Contact & Address */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-slate-900">2. Contact &amp; Address Details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Contact Name *
                </label>
                <input
                  type="text"
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Mobile Number (for SMS updates) *
                </label>
                <input
                  type="text"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="+639..."
                  className="input-field"
                />
              </div>
            </div>

            {fulfillmentType === 'delivery' && (
              <div className="mt-4 space-y-3">
                <label className="block text-xs font-semibold text-slate-700">
                  Delivery Address *
                </label>
                {addresses.length > 0 && (
                  <div className="space-y-2">
                    {addresses.map((addr) => (
                      <label
                        key={addr.id}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-sm ${
                          selectedAddressId === String(addr.id)
                            ? 'border-[#0875B9] bg-[#EAF6FF]/50'
                            : 'border-slate-200'
                        }`}
                      >
                        <input
                          type="radio"
                          name="saved_address"
                          checked={selectedAddressId === String(addr.id)}
                          onChange={() => setSelectedAddressId(String(addr.id))}
                          className="mt-1"
                        />
                        <div>
                          <span className="font-bold text-slate-800">{addr.label}</span>
                          <p className="text-xs text-slate-600">
                            {addr.street_address}, {addr.barangay}, {addr.city}
                            {addr.landmark ? ` (${addr.landmark})` : ''}
                          </p>
                        </div>
                      </label>
                    ))}
                    <label
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm ${
                        selectedAddressId === 'manual'
                          ? 'border-[#0875B9] bg-[#EAF6FF]/50'
                          : 'border-slate-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="saved_address"
                        checked={selectedAddressId === 'manual'}
                        onChange={() => setSelectedAddressId('manual')}
                      />
                      <span className="font-semibold text-slate-700">Use a different address</span>
                    </label>
                  </div>
                )}

                {(addresses.length === 0 || selectedAddressId === 'manual') && (
                  <div className="relative">
                    <MapPin className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                    <textarea
                      rows={2}
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value)}
                      placeholder="House/Unit No., Street, Barangay, City, Landmark"
                      className="input-field pl-10"
                    />
                  </div>
                )}
              </div>
            )}

            <div className="mt-4">
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Order Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Ring doorbell, preferred pickup time..."
                className="input-field"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="card p-6">
            <h2 className="text-lg font-bold text-slate-900">3. Payment Method</h2>
            <div className="mt-4 flex items-center gap-3 rounded-2xl border-2 border-[#0875B9] bg-[#EAF6FF]/50 p-4">
              <Banknote className="h-6 w-6 text-[#0875B9]" />
              <div>
                <p className="font-bold text-[#064B7A]">Cash Payment Only</p>
                <p className="text-xs text-slate-600">
                  {fulfillmentType === 'delivery'
                    ? 'Pay in cash upon delivery to your doorstep.'
                    : 'Pay in cash at the AquaPure counter upon pickup.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Summary & Promo */}
        <div className="card h-fit p-6">
          <h2 className="text-lg font-bold text-slate-900">Order Summary</h2>
          <div className="mt-4 space-y-2.5 border-b border-slate-100 pb-4">
            {items.map((item) => (
              <div key={item.product_id} className="flex justify-between text-xs text-slate-600">
                <span className="max-w-[180px] truncate">
                  {item.quantity}x {item.name}
                </span>
                <span className="font-semibold text-slate-800">
                  {formatCurrency(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          {/* Promo Code */}
          <div className="mt-4 border-b border-slate-100 pb-4">
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Tag className="h-3.5 w-3.5 text-[#0875B9]" />
              Promotional Code
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                placeholder="e.g. AQUA10"
                className="input-field !py-2 text-xs uppercase"
              />
              <button
                type="button"
                disabled={promoLoading}
                onClick={handleApplyPromo}
                className="btn-secondary !px-3.5 !py-2 text-xs"
              >
                {promoLoading ? '...' : 'Apply'}
              </button>
            </div>
            {promoError && <p className="mt-1.5 text-xs text-rose-600">{promoError}</p>}
            {appliedPromo && (
              <p className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-emerald-600">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {appliedPromo.promotion.code} applied (-{formatCurrency(discountAmount)})
              </p>
            )}
          </div>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Discount</span>
                <span>-{formatCurrency(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span>{deliveryFee === 0 ? 'Free' : formatCurrency(deliveryFee)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-100 pt-3 text-lg font-extrabold text-[#064B7A]">
              <span>Total</span>
              <span>{formatCurrency(totalAmount)}</span>
            </div>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-6 w-full">
            {submitting ? 'Placing Order...' : 'Confirm & Place Order'}
          </button>
        </div>
      </form>
    </div>
  );
}
