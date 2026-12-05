import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, Plus, Check, ShoppingBag, CircleCheck } from 'lucide-react';
import { listAddresses, saveAddress } from '../lib/addresses';
import { loadCart } from '../lib/cart';
import { cartTotals, money } from '../lib/commerce';
import { apiRequest } from '../lib/api';
import AddressForm from '../components/AddressForm';
import AddressDetails from '../components/AddressDetails';
import ApplianceImage from '../components/ApplianceImage';
import OrderSummary from '../components/OrderSummary';
import { PageHeading, Loading, ErrorNotice, EmptyState } from '../components/UI';

export default function Checkout({ onBack, onCartChanged, onOrders }) {
  const [addresses, setAddresses] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [uncertain, setUncertain] = useState(false);
  const [result, setResult] = useState(null);
  const locked = useRef(false);
  const mounted = useRef(true);
  const reload = useCallback(async () => {
    setLoading(true); setLoadError('');
    try {
      const [saved, cart] = await Promise.all([listAddresses(), loadCart()]);
      if (!mounted.current) return;
      setAddresses(saved); setItems(cart);
      setSelectedId((id) => saved.some((a) => a.id === id) ? id : (saved.find((a) => a.is_default)?.id || saved[0]?.id || ''));
      setEditing(saved.length === 0);
    } catch (err) { if (mounted.current) setLoadError(err.message); }
    finally { if (mounted.current) setLoading(false); }
  }, []);
  useEffect(() => { mounted.current = true; reload(); return () => { mounted.current = false; }; }, [reload]);

  async function addAddress(form) {
    if (locked.current) return;
    locked.current = true; setSaving(true); setError('');
    try { const address = await saveAddress(form); setAddresses((old) => [...old, address]); setSelectedId(address.id); setEditing(false); }
    catch (err) { setError(err.message); }
    finally { locked.current = false; setSaving(false); }
  }
  async function placeOrder() {
    if (locked.current || result || uncertain || !selectedId || editing) return;
    locked.current = true; setPlacing(true); setError('');
    let submitted = false;
    try {
      const fresh = await loadCart(); setItems(fresh);
      if (!fresh.length || cartTotals(fresh).hasIssues) throw new Error('Your cart has changed. Return to your cart to review availability and quantities.');
      // Database RPC remains the authority for prices, stock and transactional order creation.
      submitted = true;
      const order = await apiRequest('/api/orders', { authenticated: true, method: 'POST', body: JSON.stringify({ addressId: selectedId }) });
      if (!order.orderId) throw new Error('The order confirmation could not be verified.');
      setResult(order); setItems([]);
      await onCartChanged?.();
    } catch (err) {
      setError(err.message);
      if (submitted && (!err.status || err.status >= 500)) setUncertain(true);
    } finally { locked.current = false; setPlacing(false); }
  }
  const { count, total, hasIssues } = cartTotals(items);
  if (result) return <main className="ae-page"><section className="ae-panel ae-order-success"><CircleCheck size={52} /><p className="ae-eyebrow">ORDER RECEIVED</p><h1>Thank you for your order</h1><p>Your order is pending. No payment has been collected.</p><dl><dt>Order reference</dt><dd>{result.orderId}</dd><dt>Payment status</dt><dd>Not processed</dd></dl><button className="ae-primary" type="button" onClick={onOrders}>View my orders</button></section></main>;
  return <main className="ae-page"><PageHeading eyebrow="THE FINAL DETAILS" title="Checkout" description="Choose where your next home upgrade should arrive." onBack={onBack} backLabel="Back to cart" />
    {loading ? <Loading label="Preparing checkout…" /> : loadError ? <ErrorNotice message={loadError} onRetry={reload} /> : !items.length ? <EmptyState icon={ShoppingBag} title="Your cart is empty" action="Return to cart" onAction={onBack}>Add an appliance before checking out.</EmptyState> :
      <div className="ae-commerce-layout"><section className="ae-checkout-main"><section className="ae-panel ae-form-panel"><div className="ae-section-heading"><h2><span className="ae-step">1</span>Delivery address</h2><MapPin size={23} /></div>
        <div className="ae-address-options">{addresses.map((address) => <label key={address.id} className={`ae-address-option ${selectedId === address.id ? 'is-selected' : ''}`}>
          <input type="radio" name="shipping-address" value={address.id} checked={selectedId === address.id} disabled={placing || saving || uncertain} onChange={() => { setSelectedId(address.id); setEditing(false); setError(''); }} />
          <AddressDetails address={address} />{address.is_default && <span className="ae-badge"><Check size={12} />Default</span>}
        </label>)}</div>
        {!editing && <button className="ae-link" type="button" disabled={placing || uncertain} onClick={() => setEditing(true)}><Plus size={18} />Add a new address</button>}
        {editing && <div className="ae-checkout-address-form"><h3>New delivery address</h3><AddressForm busy={saving || placing} onSave={addAddress} onCancel={() => setEditing(false)} submitLabel="Save & use this address" /></div>}
        <ErrorNotice message={error} />
      </section><section className="ae-panel ae-form-panel"><h2><span className="ae-step">2</span>Review your appliances</h2>
        {items.map((item) => <div className="ae-checkout-item" key={item.id}><ApplianceImage src={item.product_variants?.products?.image_url} alt={item.product_variants?.products?.name || 'Appliance'} /><div><strong>{item.product_variants?.products?.name || 'Unavailable appliance'}</strong><p className="ae-small">Quantity {item.quantity} · {money(item.product_variants?.price || 0)} each</p></div><strong>{money(Math.round(Number(item.product_variants?.price || 0) * 100) * item.quantity / 100)}</strong></div>)}
      </section></section><OrderSummary count={count} total={total} onContinue={placeOrder} disabled={placing || saving || editing || !selectedId || hasIssues || uncertain} label={placing ? 'Placing order…' : 'Place pending order'}>
        {hasIssues && <p className="ae-stock-error">Some items are unavailable. Please review your cart.</p>}
        {uncertain && <div className="ae-error" role="alert"><div>The order status is uncertain. Check My Orders before trying again to avoid a duplicate order.<button className="ae-link" type="button" onClick={onOrders}>Check My Orders</button></div></div>}
      </OrderSummary></div>}
  </main>;
}
