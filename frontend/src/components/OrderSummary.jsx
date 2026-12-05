import { ArrowRight, CreditCard } from 'lucide-react';
import { money } from '../lib/commerce';

export default function OrderSummary({ count, total, disabled, onContinue, label = 'Proceed to Checkout', children }) {
  return <aside className="ae-summary ae-panel"><p className="ae-eyebrow">ONE STEP CLOSER</p><h2>Order Summary</h2>
    <dl><div><dt>Subtotal ({count} {count === 1 ? 'item' : 'items'})</dt><dd>{money(total)}</dd></div>
      <div><dt>Shipping</dt><dd>Not calculated</dd></div><div><dt>Tax</dt><dd>Not calculated</dd></div>
      <div className="ae-summary-total"><dt>Current total</dt><dd>{money(total)}</dd></div></dl>
    <p className="ae-small">Current total includes appliances only. Shipping and tax are not calculated in this version.</p>
    {children}<button className="ae-primary ae-wide" type="button" disabled={disabled} onClick={onContinue}>{label}<ArrowRight size={18} /></button>
    <div className="ae-payment-note"><CreditCard size={19} /><span>Online payment is currently unavailable. No payment will be collected.</span></div>
  </aside>;
}
