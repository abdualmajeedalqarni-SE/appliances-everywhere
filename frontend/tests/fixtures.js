// LOCAL TEST FIXTURES ONLY. Playwright intercepts HTTP. Never imported by src/.
export const userId = '11111111-1111-4111-8111-111111111111';
export const addressId = '22222222-2222-4222-8222-222222222222';
export const cartId = '33333333-3333-4333-8333-333333333333';
export const initialAddresses = [
  { id: addressId, user_id: userId, recipient_name: 'Demo Customer', phone: '0500000000', address_line1: 'Example Street, Building 12', address_line2: 'Apartment 4', city: 'Riyadh', region: 'Riyadh', postal_code: '12345', country_code: 'SA', is_default: true },
  { id: '22222222-2222-4222-8222-333333333333', user_id: userId, recipient_name: 'Demo Office', phone: '0500000000', address_line1: 'Example Office Street', address_line2: null, city: 'Riyadh', region: null, postal_code: null, country_code: 'SA', is_default: false },
];
export const initialItems = [
  { id: 'item-1', cart_id: cartId, quantity: 1, product_variants: { id: 'variant-1', sku: 'REF-001', price: '3299.00', stock_quantity: 4, is_active: true, products: { id: 'product-1', name: 'French Door Refrigerator', description: 'Stainless steel finish', image_url: '/categories/refrigerators.webp', is_active: true, is_suspended: false } } },
  { id: 'item-2', cart_id: cartId, quantity: 2, product_variants: { id: 'variant-2', sku: 'WASH-002', price: '1899.00', stock_quantity: 5, is_active: true, products: { id: 'product-2', name: 'Front Load Washing Machine', description: 'Everyday laundry essentials', image_url: '/categories/washing-machines.webp', is_active: true, is_suspended: false } } },
];
const names = ['Refrigerators','Freezers','Washing Machines','Dryers','Dishwashers','Ovens','Microwaves','Air Conditioners','Cooktops','Small Kitchen Appliances'];
export const categories = names.map((name, i) => ({ id: i + 1, name, slug: name.toLowerCase().replaceAll(' ', '-') }));

export async function installMock(page, options = {}) {
  const state = { role: options.role || 'customer', addresses: structuredClone(initialAddresses), items: structuredClone(initialItems), requests: [], orderPosts: 0, orderBody: null, failCart: false, profileName: 'Demo Customer', expired: false, rpcMissing: false, ...options };
  const user = { id: userId, aud: 'authenticated', role: 'authenticated', email: 'demo@example.test', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' };
  const session = { access_token: 'test-only-token', refresh_token: 'test-refresh', expires_at: Math.floor(Date.now() / 1000) + 3600, expires_in: 3600, token_type: 'bearer', user };
  await page.addInitScript(({ session, signedIn }) => { if (signedIn) localStorage.setItem('sb-127-auth-token', JSON.stringify(session)); }, { session, signedIn: options.signedIn !== false });
  await page.route('http://127.0.0.1:54321/**', async (route) => {
    const request = route.request(); const url = new URL(request.url()); const method = request.method();
    state.requests.push({ path: url.pathname, query: url.search, method, body: request.postDataJSON() });
    const reply = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.pathname.includes('/auth/v1/token')) return reply(session);
    if (url.pathname.includes('/auth/v1/logout')) return reply({});
    if (url.pathname.includes('/auth/v1/user')) return state.expired ? reply({ message: 'expired', code: 'bad_jwt' }, 401) : reply(user);
    const table = url.pathname.split('/').pop();
    if (table === 'profiles') { if (method === 'PATCH') state.profileName = request.postDataJSON().full_name; return reply({ id: userId, full_name: state.profileName, account_type: state.role }); }
    if (table === 'carts') return reply([{ id: cartId }]);
    if (table === 'cart_items') {
      if (state.failCart) return reply({ message: 'Cart temporarily unavailable' }, 500);
      const id = url.searchParams.get('id')?.slice(3);
      if (method === 'PATCH') { const item = state.items.find((i) => i.id === id); item.quantity = request.postDataJSON().quantity; return reply(item); }
      if (method === 'DELETE') { state.items = state.items.filter((i) => i.id !== id); return reply([{ id }]); }
      return reply(state.items);
    }
    if (table === 'product_variants') return reply(state.items.find((i) => i.product_variants.id === url.searchParams.get('id')?.slice(3))?.product_variants);
    if (table === 'addresses') {
      if (method === 'POST') { const address = { ...request.postDataJSON(), id: '22222222-2222-4222-8222-444444444444' }; state.addresses.push(address); return reply(address, 201); }
      if (method === 'PATCH') { const address = state.addresses.find((a) => a.id === url.searchParams.get('id')?.slice(3)); Object.assign(address, request.postDataJSON()); return reply(address); }
      return reply(state.addresses);
    }
    if (table === 'ae_set_default_address') {
      if (state.rpcMissing) return reply({ code: 'PGRST202', message: 'Function not found' }, 404);
      const id = request.postDataJSON().p_address_id;
      state.addresses.forEach((a) => { a.is_default = a.id === id; }); return reply(null);
    }
    if (table === 'ae_delete_address') {
      if (state.rpcMissing) return reply({ code: 'PGRST202', message: 'Function not found' }, 404);
      state.addresses = state.addresses.filter((a) => a.id !== request.postDataJSON().p_address_id); return reply(null);
    }
    if (table === 'businesses' || table === 'stores') return reply([]);
    if (table === 'categories') return reply(categories);
    return reply({ message: `Unhandled test route ${table}` }, 500);
  });
  await page.route('http://127.0.0.1:5050/**', async (route) => {
    const req = route.request(); const path = new URL(req.url()).pathname;
    const reply = (body, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path === '/api/categories') return reply(categories);
    if (path === '/api/products') return reply(state.items.map((item, i) => ({ ...item.product_variants.products, category_id: i ? 3 : 1, starting_price: item.product_variants.price, product_variants: [item.product_variants] })));
    if (path === '/api/orders' && req.method() === 'POST') {
      state.orderPosts++; state.orderBody = req.postDataJSON();
      if (state.ambiguousOrder) return route.abort();
      return reply({ orderId: '44444444-4444-4444-8444-444444444444', paymentStatus: 'not_processed' }, 201);
    }
    if (path === '/api/orders' || path === '/api/seller/orders') return reply([]);
    return reply({}, 404);
  });
  return state;
}
