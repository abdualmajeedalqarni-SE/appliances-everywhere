// Executed DOM integration tests. Real app + Supabase client, mocked HTTP only.
// jsdom does not validate CSS layout or images. Browser coverage is separate.
import { beforeEach, afterEach, test, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup, within } from '@testing-library/react';
import { installMock, userId, addressId } from './fixtures';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
function exportPreview(name) {
  const root = process.cwd() + '/';
  const output = resolve(process.cwd(), '../docs/previews') + '/';
  mkdirSync(output, { recursive: true });
  const clone = document.querySelector('.ae-app').cloneNode(true);
  clone.querySelectorAll('img').forEach((img) => {
    const src = img.getAttribute('src');
    if (src?.startsWith('/')) {
      const file = root + 'public' + src;
      if (existsSync(file)) img.setAttribute('src', 'data:image/webp;base64,' + readFileSync(file).toString('base64'));
      img.removeAttribute('loading');
    }
  });
  const css = ['src/index.css','src/App.css','src/styles/experience.css'].map((file)=>readFileSync(root+file,'utf8')).join('\n');
  writeFileSync(output+name+'.html', '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Appliances Everywhere — static UI preview</title><style>'+css+'</style></head><body><div style="padding:12px;text-align:center;background:#fff1c9;color:#624900;font:13px Arial">STATIC UI PREVIEW · Synthetic test data · Buttons are inactive · Not a live Supabase session</div>'+clone.outerHTML+'</body></html>');
}

let state, routes;
beforeEach(async () => {
  vi.resetModules(); localStorage.clear(); window.location.hash = 'home';
  window.scrollTo = vi.fn();
  HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  routes = [];
  const page = {
    addInitScript: async (fn, value) => fn(value),
    route: async (pattern, handler) => routes.push({ prefix: pattern.replace('**', ''), handler }),
  };
  state = await installMock(page);
  vi.stubGlobal('fetch', async (input, init) => {
    const req = new Request(input, init);
    const route = routes.find((r) => req.url.startsWith(r.prefix));
    if (!route) throw new Error('Unexpected test request: ' + req.url);
    const bodyText = await req.clone().text();
    let response;
    await route.handler({
      request: () => ({ url: () => req.url, method: () => req.method, postDataJSON: () => bodyText ? JSON.parse(bodyText) : null }),
      fulfill: async ({ body, status = 200, contentType = 'application/json' }) => { response = new Response(body, { status, headers: { 'Content-Type': contentType } }); },
      abort: async () => { throw new TypeError('Simulated connection failure'); },
    });
    return response;
  });
});
afterEach(async () => { cleanup(); const { supabase } = await import('../src/lib/supabase'); await supabase.auth.stopAutoRefresh(); vi.unstubAllGlobals(); });
async function start(page) { window.location.hash = page; const { default: App } = await import('../src/App'); render(<App />); }
const click = (name) => fireEvent.click(screen.getByRole('button', { name, exact: true }));

test('cart renders real service response, updates quantity and total, then removes items', async () => {
  await start('cart'); await screen.findByText('French Door Refrigerator');
  expect(document.querySelector('.ae-summary-total').textContent).toContain('7,097.00');
  exportPreview('cart');
  click('Increase quantity for French Door Refrigerator');
  await waitFor(() => expect(document.querySelector('.ae-summary-total').textContent).toContain('10,396.00'));
  const patch = state.requests.find((r) => r.method === 'PATCH' && r.path.endsWith('/cart_items'));
  expect(patch.query).toContain('cart_id=eq.'); expect(patch.query).toContain('quantity=eq.1');
  click('Remove French Door Refrigerator'); await waitFor(() => expect(screen.queryByText('French Door Refrigerator')).toBeNull());
  click('Remove Front Load Washing Machine'); await screen.findByText('Your cart is waiting for you');
});

test('stock recheck prevents unavailable quantity and disables checkout', async () => {
  await start('cart'); await screen.findByText('French Door Refrigerator');
  state.items[0].product_variants.stock_quantity = 1;
  click('Increase quantity for French Door Refrigerator');
  await screen.findByText('Only 1 available. Please reduce the quantity.');
  expect(state.requests.some((r) => r.method === 'PATCH')).toBe(false);
  state.items[0].product_variants.stock_quantity = 0; click('Refresh stock');
  await screen.findByText('Currently out of stock.'); expect(screen.getByRole('button', { name: 'Proceed to Checkout' }).disabled).toBe(true);
});

test('cart error can recover through retry', async () => {
  state.failCart = true; await start('cart'); await screen.findByText('Cart temporarily unavailable');
  state.failCart = false; click('Try again'); await screen.findByText('French Door Refrigerator');
});

test('addresses create, edit, default and delete with explicit owner filters and RPC', async () => {
  await start('my-addresses'); await screen.findByText('Demo Office');
  exportPreview('addresses');
  expect(state.requests.find((r) => r.path.endsWith('/addresses')).query).toContain(`user_id=eq.${userId}`);
  click('Add address');
  for(const [label,value] of [['Recipient name','New recipient'],['Phone number','0500000000'],['Street address','Example street'],['City','Riyadh']]) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  click('Save address'); await screen.findByText('New recipient');
  const card = screen.getByText('New recipient').closest('article'); fireEvent.click(within(card).getByRole('button',{name:'Edit',exact:true}));
  fireEvent.change(screen.getByLabelText('Recipient name'), {target:{value:'Updated recipient'}}); click('Save address'); await screen.findByText('Updated recipient');
  const patch = state.requests.find(r=>r.method==='PATCH'&&r.path.endsWith('/addresses')); expect(patch.query).toContain(`user_id=eq.${userId}`); expect(patch.body).not.toHaveProperty('user_id'); expect(patch.body).not.toHaveProperty('is_default');
  const updated=screen.getByText('Updated recipient').closest('article'); fireEvent.click(within(updated).getByRole('button',{name:'Set as default'})); await waitFor(()=>expect(updated.textContent).toContain('Default address'));
  fireEvent.click(within(updated).getByRole('button',{name:'Delete',exact:true})); fireEvent.click(within(updated).getByRole('button',{name:'Delete address',exact:true})); await waitFor(()=>expect(screen.queryByText('Updated recipient')).toBeNull());
  expect(state.requests.some(r=>r.path.endsWith('/ae_delete_address'))).toBe(true);
});

test('missing migration produces an explicit failure without local fake success', async () => {
  state.rpcMissing = true; await start('my-addresses'); await screen.findByText('Demo Office'); click('Set as default');
  await screen.findByText(/Changing the default address is not enabled yet/); expect(document.querySelector('.is-default').textContent).toContain('Demo Customer');
});

test('account sends only full_name and updates displayed profile', async () => {
  await start('my-account'); const input = await screen.findByLabelText('Full name'); exportPreview('account'); fireEvent.change(input,{target:{value:'Updated Name'}}); click('Save changes');
  await screen.findByText('Changes saved'); expect(state.requests.find(r=>r.method==='PATCH'&&r.path.endsWith('/profiles')).body).toEqual({full_name:'Updated Name'});
  expect(screen.getByLabelText('Email address').readOnly).toBe(true);
});

test('payment settings collects no card data and drawer has account routes', async () => {
  await start('payment-settings'); await screen.findByText('Online payments are coming later'); expect(document.querySelectorAll('main input').length).toBe(0); exportPreview('payment-settings');
  click('Open navigation menu'); const dialog = screen.getByRole('dialog');
  for(const name of ['Home','Categories','My Account','My Addresses','Payment Settings','My Orders','Logout']) expect(within(dialog).getByRole('button',{name,exact:true})).toBeTruthy();
  fireEvent.click(within(dialog).getByRole('button',{name:'My Addresses',exact:true})); await screen.findByText('Demo Office');
});

test('checkout uses existing address and one order request; no address insertion', async () => {
  await start('checkout'); await screen.findByText('Demo Office'); expect(document.querySelector('input[name="shipping-address"]:checked').value).toBe(addressId); exportPreview('checkout');
  fireEvent.click(document.querySelectorAll('input[name="shipping-address"]')[1]); const place=screen.getByRole('button',{name:'Place pending order'}); fireEvent.click(place); fireEvent.click(place);
  await screen.findByText('Thank you for your order'); expect(state.orderPosts).toBe(1); expect(state.orderBody.addressId).toBe(state.addresses[1].id);
  expect(state.requests.some(r=>r.method==='POST'&&r.path.endsWith('/addresses'))).toBe(false);
});

test('uncertain order outcome blocks immediate retry and links to order history', async () => {
  state.ambiguousOrder=true; await start('checkout'); await screen.findByText('Demo Office'); click('Place pending order');
  await screen.findByText(/The order status is uncertain/); expect(screen.getByRole('button',{name:'Place pending order'}).disabled).toBe(true); expect(state.orderPosts).toBe(1);
});

test('signed-out cart redirects to login then returns to cart', async () => {
  localStorage.clear(); await start('cart'); await screen.findByText('Welcome Back'); fireEvent.change(screen.getByLabelText('Email'),{target:{value:'demo@example.test'}}); fireEvent.change(screen.getByLabelText('Password'),{target:{value:'test-only-password'}}); click('Login');
  await screen.findByRole('heading',{name:'Shopping Cart',exact:true});
});

test('expired session mutation redirects to login', async () => {
  await start('my-account'); const input = await screen.findByLabelText('Full name'); state.expired=true;
  fireEvent.change(input,{target:{value:'New Name'}}); click('Save changes'); await screen.findByText('Welcome Back');
});

test('seller keeps dashboard and cannot open customer cart', async () => {
  state.role='seller'; await start('seller-dashboard'); await waitFor(()=>expect(document.querySelector('.seller-dashboard')).toBeTruthy());
  fireEvent.click(screen.getByRole('button',{name:'Open navigation menu'})); fireEvent.click(within(screen.getByRole('dialog')).getByRole('button',{name:'Home',exact:true}));
  await screen.findByText(/A better everyday/);
  window.location.hash='cart'; fireEvent(window,new HashChangeEvent('hashchange')); await screen.findByText('Customer account required');
});


test('categories map all ten local assets and recover failed images', async () => {
  await start('categories'); await screen.findByText('Small Kitchen Appliances');
  const imgs = document.querySelectorAll('.ae-category-card img'); expect(imgs.length).toBe(10);
  const root = resolve(process.cwd(), 'public');
  for(const img of imgs) expect(existsSync(root+img.getAttribute('src'))).toBe(true);
  exportPreview('categories');
  fireEvent.error(imgs[2]); expect(imgs[2].getAttribute('src')).toContain('refrigerators.webp');
  fireEvent.error(imgs[2]); expect(imgs[2].getAttribute('src')).toContain('appliance-fallback.svg');
});
