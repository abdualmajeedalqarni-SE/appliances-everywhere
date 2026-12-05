import { useCallback, useEffect, useRef, useState } from 'react';
import { MapPin, Plus, Pencil, Trash2, Check } from 'lucide-react';
import { listAddresses, saveAddress, deleteAddress, setDefaultAddress } from '../lib/addresses';
import AddressForm from '../components/AddressForm';
import AddressDetails from '../components/AddressDetails';
import { PageHeading, Loading, ErrorNotice, EmptyState } from '../components/UI';

export default function MyAddresses({ onBack }) {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [editor, setEditor] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const locked = useRef(false);
  const mounted = useRef(true);
  const reload = useCallback(async () => {
    setLoading(true); setError('');
    try { const result = await listAddresses(); if (mounted.current) setAddresses(result); }
    catch (err) { if (mounted.current) setError(err.message); }
    finally { if (mounted.current) setLoading(false); }
  }, []);
  useEffect(() => { mounted.current = true; reload(); return () => { mounted.current = false; }; }, [reload]);
  async function mutate(action, success) {
    if (locked.current) return;
    locked.current = true; setBusy(true); setActionError(''); setMessage('');
    try { await action(); setEditor(null); setDeleteId(null); setMessage(success); await reload(); }
    catch (err) { setActionError(err.message); }
    finally { locked.current = false; setBusy(false); }
  }
  return <main className="ae-page"><PageHeading eyebrow="DELIVERED TO YOUR DOOR" title="My Addresses" description="Save your delivery details for a simpler checkout." onBack={onBack}
    action={<button className="ae-primary" type="button" disabled={busy || loading || !!editor} onClick={() => { setEditor({}); setActionError(''); setMessage(''); }}><Plus size={18} />Add address</button>} />
    <ErrorNotice message={actionError} />{message && <p className="ae-success" role="status">{message}</p>}
    {editor && <section className="ae-panel ae-form-panel ae-address-editor"><h2>{editor.id ? 'Edit address' : 'New address'}</h2><AddressForm key={editor.id || 'new'} initialValue={editor} busy={busy} onCancel={() => setEditor(null)} onSave={(form) => mutate(() => saveAddress(form, editor.id), 'Address saved.')} /></section>}
    {loading ? <Loading label="Loading your saved addresses…" /> : error ? <ErrorNotice message={error} onRetry={reload} /> : !addresses.length ? (!editor && <EmptyState icon={MapPin} title="Where should we deliver?" action="Add your first address" onAction={() => setEditor({})}>Save an address once and select it whenever you check out.</EmptyState>) :
      <div className="ae-address-grid">{addresses.map((address) => <article className={`ae-panel ae-address-card ${address.is_default ? 'is-default' : ''}`} key={address.id}>
        <div className="ae-card-top"><MapPin size={22} />{address.is_default && <span className="ae-badge"><Check size={13} />Default address</span>}</div><AddressDetails address={address} />
        <div className="ae-address-actions"><button className="ae-link" type="button" disabled={busy || !!editor} onClick={() => { setEditor(address); setActionError(''); }}><Pencil size={15} />Edit</button>
          <button className="ae-remove" type="button" disabled={busy || !!editor} onClick={() => { setDeleteId(address.id); setActionError(''); }}><Trash2 size={15} />Delete</button>
          {!address.is_default && <button className="ae-link" type="button" disabled={busy || !!editor} onClick={() => mutate(() => setDefaultAddress(address.id), 'Default address updated.')}>Set as default</button>}</div>
        {deleteId === address.id && <div className="ae-confirm" role="group" aria-label="Confirm address deletion"><p>Delete this saved address?</p><button className="ae-danger" type="button" disabled={busy} onClick={() => mutate(() => deleteAddress(address.id), 'Address deleted.')}>Delete address</button><button className="ae-secondary" type="button" disabled={busy} onClick={() => setDeleteId(null)}>Keep address</button></div>}
      </article>)}</div>}
  </main>;
}
