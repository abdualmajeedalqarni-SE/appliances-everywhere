import { useCallback, useEffect, useRef, useState } from 'react';
import { ShoppingBag, Plus, Minus, Trash2, ArrowLeft } from 'lucide-react';
import { loadCart, updateCartQuantity, removeCartItem } from '../lib/cart';
import { cartTotals, lineIssue, money } from '../lib/commerce';
import ApplianceImage from '../components/ApplianceImage';
import OrderSummary from '../components/OrderSummary';
import { PageHeading, Loading, ErrorNotice, EmptyState } from '../components/UI';

export default function Cart({ onBack, onCartChanged, onCheckout }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(null);
  const locked = useRef(false);
  const mounted = useRef(true);
  const reload = useCallback(async () => {
    setLoading(true); setError('');
    try { const result = await loadCart(); if (mounted.current) setItems(result); }
    catch (err) { if (mounted.current) setError(err.message); }
    finally { if (mounted.current) setLoading(false); }
  }, []);
  useEffect(() => { mounted.current = true; reload(); return () => { mounted.current = false; }; }, [reload]);

  async function change(item, quantity) {
    if (locked.current) return;
    locked.current = true; setBusy(item.id); setActionError('');
    try {
      if (quantity === null) {
        await removeCartItem(item);
        if (mounted.current) setItems((previous) => previous.filter((i) => i.id !== item.id));
      } else {
        const updated = await updateCartQuantity(item, quantity);
        if (mounted.current) setItems((previous) => previous.map((i) => i.id === item.id ? updated : i));
      }
      await onCartChanged?.();
    } catch (err) {
      if (mounted.current) { setActionError(err.message); await reload(); }
    } finally { locked.current = false; if (mounted.current) setBusy(null); }
  }
  const { count, total, hasIssues } = cartTotals(items);
  return <main className="ae-page">
    <PageHeading eyebrow="YOUR NEXT HOME UPGRADE" title="Shopping Cart" description={items.length ? `${count} ${count === 1 ? 'item' : 'items'} selected for your home.` : 'A little closer to a better everyday.'} onBack={onBack} />
    {loading ? <Loading label="Loading your cart…" /> : error ? <ErrorNotice message={error} onRetry={reload} /> : items.length === 0 ?
      <EmptyState icon={ShoppingBag} title="Your cart is waiting for you" action="Explore appliances" onAction={onBack}>Find the right appliances for your everyday. Items you add will appear here.</EmptyState> :
      <div className="ae-commerce-layout"><section><ErrorNotice message={actionError} />
        <div className="ae-cart-list ae-panel"><div className="ae-cart-labels"><span>APPLIANCE</span><span>QUANTITY</span><span>SUBTOTAL</span></div>
          {items.map((item) => {
            const variant = item.product_variants;
            const product = variant?.products;
            const issue = lineIssue(item);
            return <article className="ae-cart-row" key={item.id} aria-busy={busy === item.id}>
              <ApplianceImage className="ae-cart-image" src={product?.image_url} alt={product?.name || 'Appliance'} />
              <div className="ae-cart-info"><h2>{product?.name || 'Unavailable appliance'}</h2><p className="ae-small">SKU: {variant?.sku || 'Unavailable'}</p>
                <p className="ae-unit-price">{variant?.price != null ? money(variant.price) : 'Price unavailable'} <span>/ unit</span></p>
                <p className={issue ? 'ae-stock-error' : 'ae-stock'}>{issue || 'Available'}</p>
                <button className="ae-remove" type="button" disabled={busy !== null} onClick={() => change(item, null)} aria-label={`Remove ${product?.name || 'appliance'}`}><Trash2 size={15} />Remove</button>
              </div>
              <div className="ae-quantity" aria-label={`Quantity for ${product?.name || 'appliance'}`}>
                <button type="button" aria-label={`Decrease quantity for ${product?.name}`} disabled={busy !== null || item.quantity <= 1} onClick={() => change(item, Math.max(1, Math.min(item.quantity - 1, variant?.stock_quantity || 1)))}><Minus size={16} /></button>
                <output aria-live="polite">{item.quantity}</output>
                <button type="button" aria-label={`Increase quantity for ${product?.name}`} disabled={busy !== null || Boolean(issue) || item.quantity >= (variant?.stock_quantity ?? 0)} onClick={() => change(item, item.quantity + 1)}><Plus size={16} /></button>
              </div>
              <strong className="ae-line-total">{variant?.price != null ? money(Math.round(Number(variant.price) * 100) * item.quantity / 100) : '—'}</strong>
            </article>;
          })}</div>
        <div className="ae-cart-foot"><button className="ae-link" type="button" onClick={onBack}><ArrowLeft size={16} />Continue shopping</button><button className="ae-link" disabled={busy !== null} type="button" onClick={reload}>Refresh stock</button></div>
      </section><OrderSummary count={count} total={total} disabled={busy !== null || hasIssues} onContinue={onCheckout}>{hasIssues && <p className="ae-stock-error" role="alert">Resolve unavailable items before continuing.</p>}</OrderSummary></div>}
  </main>;
}
