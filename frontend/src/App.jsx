import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
const SellerDashboard = lazy(() => import('./pages/SellerDashboard'));
import Register from './pages/Register';
import Login from './pages/Login';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import MyOrders from './pages/MyOrders';
import Categories from './pages/Categories';
import MyAccount from './pages/MyAccount';
import MyAddresses from './pages/MyAddresses';
import PaymentSettings from './pages/PaymentSettings';
import AppShell from './components/AppShell';
import ProductCard from './components/ProductCard';
import { Loading, ErrorNotice, PageHeading } from './components/UI';
import { addToCart, getCartCount } from './lib/cart';
import { apiRequest } from './lib/api';
import { supabase, configurationError } from './lib/supabase';
import './App.css';
import './styles/experience.css';

const pages = new Set(['home', 'categories', 'category-products', 'login', 'register', 'cart', 'checkout', 'my-orders', 'my-account', 'my-addresses', 'payment-settings', 'seller-dashboard']);
const customerPages = new Set(['cart', 'checkout', 'my-orders']);
const privatePages = new Set([...customerPages, 'my-account', 'my-addresses', 'payment-settings', 'seller-dashboard']);
const readPage = () => { const value = window.location.hash.slice(1); return pages.has(value) ? value : 'home'; };

export default function App() {
  if (configurationError) return <main className="ae-page"><h1>Appliances Everywhere</h1><ErrorNotice message={configurationError} /><p>Add the public Supabase project URL and publishable key to frontend/.env, then restart the development server. See README_WINDOWS_AR.md.</p></main>;
  return <Marketplace />;
}

function Marketplace() {
  const [page, setPage] = useState(readPage);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [cartCount, setCartCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [session, setSession] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [profileError, setProfileError] = useState('');
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [notice, setNotice] = useState('');
  const [adding, setAdding] = useState(null);
  const addingRef = useRef(false);
  const returnPage = useRef('home');
  const redirectAfterLogin = useRef(false);
  const pageRef = useRef(page);
  useEffect(() => { pageRef.current = page; }, [page]);

  const navigate = useCallback((next) => {
    if (!pages.has(next)) return;
    window.location.hash = next;
    setPage(next); window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  useEffect(() => {
    const changed = () => setPage(readPage());
    window.addEventListener('hashchange', changed);
    return () => window.removeEventListener('hashchange', changed);
  }, []);
  const loadData = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [categoryData, productData] = await Promise.all([apiRequest('/api/categories'), apiRequest('/api/products')]);
      if (!Array.isArray(categoryData) || !Array.isArray(productData)) throw new Error('Unexpected marketplace response.');
      setCategories(categoryData); setProducts(productData);
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { loadData(); }, [loadData]);
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) setNotice(sessionError.message);
      setSession(data.session); setAuthLoading(false);
    }).catch((err) => { if (active) { setNotice(err.message); setAuthLoading(false); } });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      if (active) { setSession(newSession); setAuthLoading(false); }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    let active = true;
    setProfile(null); setProfileError('');
    if (!session?.user?.id) { setProfileLoading(false); return; }
    setProfileLoading(true);
    supabase.from('profiles').select('id, full_name, account_type').eq('id', session.user.id).single().then(({ data, error: err }) => {
      if (!active) return;
      if (err) setProfileError('Unable to load your account. Please retry or sign out and sign in again.');
      else setProfile(data);
      setProfileLoading(false);
    }).catch(() => { if (active) { setProfileError('Unable to load your account. Please retry.'); setProfileLoading(false); } });
    return () => { active = false; };
  }, [session?.user?.id, profileAttempt]);
  const refreshCartCount = useCallback(async () => {
    try { setCartCount(await getCartCount()); } catch { /* A badge failure must not turn a completed order into a failed order. */ }
  }, []);
  useEffect(() => {
    let active = true;
    setCartCount(0);
    if (session?.user?.id && profile?.account_type === 'customer') {
      getCartCount().then((count) => { if (active) setCartCount(count); }).catch(() => {});
    }
    return () => { active = false; };
  }, [session?.user?.id, profile?.account_type]);
  useEffect(() => {
    const expired = () => {
      if (privatePages.has(pageRef.current)) returnPage.current = pageRef.current;
      setNotice('Please sign in again to continue.'); navigate('login');
    };
    window.addEventListener('ae:session-expired', expired);
    return () => window.removeEventListener('ae:session-expired', expired);
  }, [navigate]);
  useEffect(() => {
    if (!authLoading && !session && privatePages.has(page)) {
      returnPage.current = page; setNotice('Please sign in to continue.'); navigate('login');
    }
    if (redirectAfterLogin.current && session && profile && !profileLoading) {
      redirectAfterLogin.current = false;
      const next = returnPage.current;
      navigate(profile.account_type === 'seller' && (next === 'home' || customerPages.has(next)) ? 'seller-dashboard' : next);
      returnPage.current = 'home';
    }
  }, [authLoading, session, profile, profileLoading, page, navigate]);

  async function logout() {
    const { error: err } = await supabase.auth.signOut();
    if (err) { setNotice(err.message); return; }
    setSession(null); setProfile(null); setCartCount(0); setNotice(''); returnPage.current = 'home'; navigate('home');
  }
  async function handleAdd(product) {
    if (!session) { returnPage.current = 'home'; setNotice('Sign in to add appliances to your cart.'); navigate('login'); return; }
    if (addingRef.current) return;
    addingRef.current = true; setAdding(product.id); setNotice('');
    try {
      const variant = [...(product.product_variants || [])].filter((v) => v.stock_quantity > 0).sort((a, b) => Number(a.price) - Number(b.price))[0];
      if (!variant) throw new Error('This appliance is currently unavailable.');
      await addToCart(variant.id); await refreshCartCount(); setNotice(`${product.name} added to your cart.`);
    } catch (err) { setNotice(err.message); }
    finally { addingRef.current = false; setAdding(null); }
  }
  const chooseCategory = (id) => { setSelectedCategory(String(id)); setSearch(''); navigate('category-products'); };
  const goHome = () => { setSelectedCategory('all'); navigate('home'); };
  const visible = products.filter((p) => p.name?.toLowerCase().includes(search.toLowerCase()) && (page !== 'category-products' || selectedCategory === 'all' || String(p.category_id) === selectedCategory));
  const productGrid = (list) => <div className="product-grid">{list.map((product) => <ProductCard key={product.id} product={product} onAdd={handleAdd} busy={adding === product.id} />)}</div>;

  let content;
  const privatePage = privatePages.has(page);
  const currentProfile = profile?.id === session?.user?.id;
  if (privatePage && (authLoading || profileLoading || !session)) content = <main className="ae-page"><Loading label="Checking your account…" /></main>;
  else if (privatePage && (profileError || !profile || !currentProfile)) content = <main className="ae-page"><ErrorNotice message={profileError || 'Your account profile is unavailable.'} onRetry={() => setProfileAttempt((n) => n + 1)} /><button className="ae-secondary" type="button" onClick={logout}>Sign out</button></main>;
  else if ((customerPages.has(page) && profile?.account_type !== 'customer') || (page === 'seller-dashboard' && profile?.account_type !== 'seller')) content = <main className="ae-page"><h1>{page === 'seller-dashboard' ? 'Seller account required' : 'Customer account required'}</h1><p>This page is not available for your account type.</p><button className="ae-primary" onClick={goHome}>Back to Home</button></main>;
  else if (page === 'login') content = <Login onBack={goHome} onSuccess={() => { redirectAfterLogin.current = true; setNotice(''); setProfileAttempt((n) => n + 1); }} />;
  else if (page === 'register') content = <Register onBack={goHome} />;
  else if (page === 'seller-dashboard') content = <Suspense fallback={<Loading label="Loading seller dashboard…" />}><SellerDashboard profile={profile} onLogout={logout} onNavigate={navigate} /></Suspense>;
  else if (page === 'cart') content = <Cart key={session.user.id} onBack={goHome} onCartChanged={refreshCartCount} onCheckout={() => navigate('checkout')} />;
  else if (page === 'checkout') content = <Checkout key={session.user.id} onBack={() => navigate('cart')} onCartChanged={refreshCartCount} onOrders={() => navigate('my-orders')} />;
  else if (page === 'my-orders') content = <MyOrders key={session.user.id} onBack={goHome} />;
  else if (page === 'my-account') content = <MyAccount key={session.user.id} profile={profile} user={session.user} onBack={goHome} onUpdated={setProfile} />;
  else if (page === 'my-addresses') content = <MyAddresses key={session.user.id} onBack={goHome} />;
  else if (page === 'payment-settings') content = <PaymentSettings onBack={goHome} />;
  else if (page === 'categories') content = <Categories categories={categories} loading={loading} error={error} onRetry={loadData} onBack={goHome} onSelectCategory={chooseCategory} />;
  else if (page === 'category-products') content = <main className="ae-page"><PageHeading eyebrow="FIND YOUR NEXT UPGRADE" title={categories.find((c) => String(c.id) === selectedCategory)?.name || 'Appliances'} description="Explore appliances in this category." onBack={() => navigate('categories')} backLabel="Back to categories" />{loading ? <Loading /> : error ? <ErrorNotice message={error} onRetry={loadData} /> : <>{!visible.length && <p>No products available in this category yet.</p>}{productGrid(visible)}</>}</main>;
  else content = <><section className="hero"><p className="ae-eyebrow">APPLIANCES EVERYWHERE</p><h2>A better everyday<br />starts at home.</h2><p>Discover appliances from independent sellers, all in one marketplace.</p><button className="ae-primary" type="button" onClick={() => navigate('categories')}>Shop by Category</button></section><main className="content"><div className="ae-section-heading"><h2>Featured Products</h2><button type="button" className="ae-link" onClick={() => navigate('categories')}>Browse categories →</button></div>{loading ? <Loading label="Loading appliances…" /> : error ? <ErrorNotice message={error} onRetry={loadData} /> : <>{!visible.length && <p>No products found.</p>}{productGrid(visible)}{categories.map((category) => {
    const list = visible.filter((p) => String(p.category_id) === String(category.id));
    return list.length > 0 && <section className="category-section" key={category.id}><div className="ae-section-heading"><h2>{category.name}</h2><button className="ae-link" onClick={() => chooseCategory(category.id)}>View all →</button></div>{productGrid(list.slice(0, 4))}</section>;
  })}</>}</main></>;
  return <AppShell page={page} navigate={navigate} session={session} profile={profile} cartCount={cartCount} onLogout={logout} search={search} setSearch={setSearch}>{notice && <div className="ae-global-notice" role="status"><span>{notice}</span><button className="ae-link" onClick={() => setNotice('')} aria-label="Dismiss notification">Dismiss</button></div>}{content}</AppShell>;
}
