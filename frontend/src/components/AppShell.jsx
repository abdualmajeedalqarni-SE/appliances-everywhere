import { useEffect, useRef, useState } from 'react';
import { Menu, X, House, LayoutGrid, UserRound, MapPin, CreditCard, Package, ShoppingBag, LogOut, LogIn, UserPlus, Store, Search, ArrowUpRight } from 'lucide-react';

export default function AppShell({ children, page, navigate, session, profile, cartCount, onLogout, search, setSearch }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    if (open && !dialog.current.open) dialog.current.showModal();
    if (!open && dialog.current.open) dialog.current.close();
    const original = document.body.style.overflow;
    if (open) document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = original; };
  }, [open]);
  const go = (target) => { setOpen(false); navigate(target); };
  const customer = profile?.account_type === 'customer';
  const links = [
    ['home', 'Home', House], ['categories', 'Categories', LayoutGrid],
    ...(session ? [['my-account', 'My Account', UserRound], ['my-addresses', 'My Addresses', MapPin], ['payment-settings', 'Payment Settings', CreditCard]] : []),
    ...(customer ? [['cart', 'Shopping Cart', ShoppingBag], ['my-orders', 'My Orders', Package]] : []),
    ...(profile?.account_type === 'seller' ? [['seller-dashboard', 'Seller Dashboard', Store]] : []),
    ...(!session ? [['login', 'Login', LogIn], ['register', 'Register', UserPlus], ['register', 'Become a Seller', Store]] : []),
  ];
  return <div className="ae-app"><a className="ae-skip" href="#main-content">Skip to content</a>
    <div className="ae-topbar"><span>A home for every appliance.</span><span>Appliances Everywhere · Saudi Arabia</span></div>
    <header className="ae-header"><div className="ae-header-inner">
      <button className="ae-icon-button" type="button" aria-label="Open navigation menu" aria-expanded={open} aria-controls="ae-navigation" onClick={() => setOpen(true)}><Menu size={22} /></button>
      <button className="ae-brand" type="button" onClick={() => go('home')} aria-label="Appliances Everywhere home"><span className="ae-brand-mark"><House size={24} /></span><span>Appliances<span className="ae-brand-second">Everywhere<span className="ae-brand-dot">.</span></span></span></button>
      <form className="ae-search" onSubmit={(event) => { event.preventDefault(); go('home'); }}><Search size={19} /><input type="search" aria-label="Search appliances" placeholder="Find your next home upgrade" value={search} onChange={(event) => setSearch(event.target.value)} /></form>
      <div className="ae-header-actions"><button type="button" className="ae-account-button" onClick={() => go(session ? 'my-account' : 'login')}><UserRound size={20} /><span>{session ? 'My Account' : 'Sign in'}</span></button>
        {(!session || customer) && <button type="button" className="ae-cart-button" onClick={() => go('cart')} aria-label={`Shopping cart, ${cartCount} items`}><ShoppingBag size={20} /><span>Cart</span><span className="ae-cart-count">{cartCount}</span></button>}</div>
    </div></header>
    <dialog ref={dialog} id="ae-navigation" className="ae-drawer" aria-label="Main navigation" onCancel={() => setOpen(false)} onClose={() => setOpen(false)} onClick={(event) => { if (event.target === dialog.current && event.clientX > dialog.current.getBoundingClientRect().right) setOpen(false); }}>
      <div className="ae-drawer-heading"><strong>Appliances Everywhere</strong><button className="ae-icon-button" type="button" aria-label="Close navigation menu" onClick={() => setOpen(false)}><X size={21} /></button></div>
      <div className="ae-drawer-user"><div className="ae-avatar ae-avatar-small"><UserRound size={25} /></div><div><strong>{profile?.full_name || (session ? 'Your account' : 'Welcome home')}</strong><span>{profile?.account_type || 'Find something for your home'}</span></div></div>
      <nav className="ae-nav">{links.map(([target, label, Icon]) => <button key={label} className={page === target ? 'is-active' : ''} type="button" aria-current={page === target ? 'page' : undefined} onClick={() => go(target)}><Icon size={19} /><span>{label}</span>{page === target && <ArrowUpRight size={16} />}</button>)}</nav>
      {session && <button className="ae-logout" type="button" onClick={() => { setOpen(false); onLogout(); }}><LogOut size={19} />Logout</button>}
      <p className="ae-drawer-caption">Good appliances.<br />Better everyday living.</p>
    </dialog>
    <div id="main-content" tabIndex={-1}>{children}</div>
    <footer className="ae-footer"><strong>Appliances Everywhere<span>.</span></strong><span>Appliances for every home. All in one place.</span><span>Saudi Arabia · SAR</span></footer>
  </div>;
}
