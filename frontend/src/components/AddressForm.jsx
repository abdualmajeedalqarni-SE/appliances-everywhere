import { useState } from 'react';
import { emptyAddress } from '../lib/addresses';

const fields = [
  ['recipient_name', 'Recipient name', 'name', true], ['phone', 'Phone number', 'tel', true],
  ['address_line1', 'Street address', 'address-line1', true], ['address_line2', 'Apartment / building (optional)', 'address-line2'],
  ['city', 'City', 'address-level2', true], ['region', 'Region (optional)', 'address-level1'], ['postal_code', 'Postal code (optional)', 'postal-code'],
];
export default function AddressForm({ initialValue, onSave, onCancel, busy, submitLabel = 'Save address' }) {
  const [form, setForm] = useState({ ...emptyAddress, ...Object.fromEntries(Object.entries(initialValue || {}).map(([k, v]) => [k, v ?? ''])) });
  return <form className="ae-form" onSubmit={(event) => { event.preventDefault(); onSave(form); }}>
    <fieldset disabled={busy}><div className="ae-form-grid">{fields.map(([name, label, autoComplete, required]) => <label key={name} className={name.startsWith('address_') ? 'ae-span-two' : ''}>
      {label}<input name={name} value={form[name]} type={name === 'phone' ? 'tel' : 'text'} autoComplete={autoComplete} maxLength={name === 'phone' ? 30 : 200} required={required}
        onChange={(event) => setForm({ ...form, [name]: event.target.value })} /></label>)}
      <label>Country<select name="country_code" value={form.country_code} onChange={(event) => setForm({ ...form, country_code: event.target.value })} autoComplete="country">
        <option value="SA">Saudi Arabia</option>{form.country_code !== 'SA' && <option value={form.country_code}>{form.country_code}</option>}
      </select></label></div>
      <div className="ae-actions"><button type="submit" className="ae-primary">{busy ? 'Saving…' : submitLabel}</button><button type="button" className="ae-secondary" onClick={onCancel}>Cancel</button></div>
    </fieldset>
  </form>;
}
