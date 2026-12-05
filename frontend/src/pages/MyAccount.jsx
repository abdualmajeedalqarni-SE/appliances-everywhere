import { useRef, useState } from 'react';
import { UserRound, ShieldCheck } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { checkError, requireUser } from '../lib/session';
import { PageHeading, ErrorNotice } from '../components/UI';

export default function MyAccount({ profile, user, onBack, onUpdated }) {
  const [name, setName] = useState(profile.full_name || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const locked = useRef(false);
  async function save(event) {
    event.preventDefault();
    if (locked.current) return;
    if (!name.trim()) { setError('Please enter your full name.'); return; }
    locked.current = true; setBusy(true); setError(''); setSaved(false);
    try {
      const authenticated = await requireUser();
      const { data, error: updateError } = await supabase.from('profiles').update({ full_name: name.trim() }).eq('id', authenticated.id).select('id, full_name, account_type').single();
      checkError(updateError);
      onUpdated(data); setName(data.full_name); setSaved(true);
    } catch (err) { setError(err.message); }
    finally { locked.current = false; setBusy(false); }
  }
  return <main className="ae-page"><PageHeading eyebrow="YOUR PERSONAL SPACE" title="My Account" description="Keep your account details up to date." onBack={onBack} />
    <div className="ae-account-layout"><section className="ae-panel ae-profile-card"><div className="ae-avatar"><UserRound size={34} /></div><h2>{profile.full_name || 'Your account'}</h2><span className="ae-badge">{profile.account_type}</span><p>{user.email}</p><div className="ae-note"><ShieldCheck size={20} /><span>Your account type controls your marketplace access.</span></div></section>
      <section className="ae-panel ae-form-panel"><h2>Personal information</h2><p className="ae-muted">The name shown on your account.</p><ErrorNotice message={error} />
        <form className="ae-form" onSubmit={save}><fieldset disabled={busy}><label>Full name<input value={name} maxLength={120} autoComplete="name" required onChange={(event) => { setName(event.target.value); setSaved(false); }} /></label>
          <label>Email address<input type="email" value={user.email || ''} readOnly autoComplete="email" /></label><p className="ae-small">Your sign-in email is shown for reference. Email changes are not available on this page.</p>
          <div className="ae-actions"><button className="ae-primary" type="submit" disabled={name.trim() === profile.full_name}>{busy ? 'Saving…' : 'Save changes'}</button>{saved && <span className="ae-stock" role="status">Changes saved</span>}</div>
        </fieldset></form>
      </section></div>
  </main>;
}
