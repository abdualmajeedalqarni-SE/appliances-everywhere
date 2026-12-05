import { CreditCard, LockKeyhole, CircleCheck } from 'lucide-react';
import { PageHeading } from '../components/UI';
export default function PaymentSettings({ onBack }) {
  return <main className="ae-page"><PageHeading eyebrow="CLEAR & SIMPLE" title="Payment Settings" description="Everything you need to know about payments." onBack={onBack} />
    <section className="ae-panel ae-payment-card"><div className="ae-payment-illustration"><CreditCard size={76} strokeWidth={1.2} /><LockKeyhole size={26} /></div><span className="ae-badge ae-badge-neutral">Not available yet</span>
      <h2>Online payments are coming later</h2><p>A payment provider has not been connected. You cannot add a card or pay online at this time.</p>
      <div className="ae-payment-facts"><p><CircleCheck size={19} />No card numbers, expiry dates or security codes are collected or stored.</p><p><CircleCheck size={19} />Placing an order creates a pending order. It does not charge you.</p></div>
      <button className="ae-secondary" type="button" onClick={onBack}>Back to shop</button>
    </section></main>;
}
