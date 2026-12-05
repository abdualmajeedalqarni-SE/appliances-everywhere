import { test, expect } from '@playwright/test';
import { installMock, userId, addressId } from './fixtures';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
const previewDir = fileURLToPath(new URL('../../docs/previews/', import.meta.url));

async function noOverflow(page) { expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); }
async function capture(page, name) {
  fs.mkdirSync(previewDir, { recursive: true });
  await page.evaluate(() => { const note = document.createElement('div'); note.id = 'test-preview-label'; note.textContent = 'LOCAL UI TEST · Simulated API data · Not a live Supabase verification'; Object.assign(note.style, { position: 'fixed', bottom: '0', left: '0', width: '100%', background: '#142c3d', color: 'white', textAlign: 'center', padding: '7px', font: '11px Arial', zIndex: '9999' }); document.body.append(note); });
  await page.screenshot({ path: `${previewDir}/${name}.png`, fullPage: true });
  await page.locator('#test-preview-label').evaluate((node) => node.remove());
}

test('all ten local category images render; failed source uses real fallback', async ({ page }) => {
  await installMock(page); await page.setViewportSize({ width: 1440, height: 1000 }); await page.goto('/#categories');
  await expect(page.locator('.ae-category-card')).toHaveCount(10);
  await page.locator('.ae-category-card').last().scrollIntoViewIfNeeded();
  await expect.poll(() => page.locator('.ae-category-card img').evaluateAll((imgs) => imgs.every((i) => i.complete && i.naturalWidth > 0))).toBe(true);
  await page.evaluate(() => scrollTo(0, 0)); await capture(page, 'categories-desktop');
  await page.locator('.ae-category-card img').first().evaluate((img) => { img.src = '/missing-category-test.png'; });
  await expect.poll(() => page.locator('.ae-category-card img').first().evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  await page.setViewportSize({ width: 390, height: 844 }); await noOverflow(page); await capture(page, 'categories-mobile');
});

test('cart quantity, subtotals, owner-scoped mutations, removal and empty state', async ({ page }) => {
  const state = await installMock(page); await page.setViewportSize({ width: 1440, height: 1000 }); await page.goto('/#cart');
  await expect(page.locator('.ae-cart-row')).toHaveCount(2); await expect(page.locator('.ae-summary-total')).toContainText('7,097.00');
  await capture(page, 'cart-desktop');
  await page.getByRole('button', { name: 'Increase quantity for French Door Refrigerator', exact: true }).click();
  await expect(page.locator('.ae-summary-total')).toContainText('10,396.00');
  const mutation = state.requests.find((r) => r.path.endsWith('/cart_items') && r.method === 'PATCH');
  expect(mutation.query).toContain('cart_id=eq.'); expect(mutation.query).toContain('quantity=eq.1');
  await page.setViewportSize({ width: 390, height: 844 }); await noOverflow(page); await capture(page, 'cart-mobile');
  await page.getByRole('button', { name: 'Remove French Door Refrigerator', exact: true }).click(); await expect(page.locator('.ae-cart-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Remove Front Load Washing Machine', exact: true }).click(); await expect(page.getByText('Your cart is waiting for you')).toBeVisible();
});

test('stock decrease is rechecked; unavailable item blocks checkout', async ({ page }) => {
  const state = await installMock(page); await page.goto('/#cart'); await expect(page.locator('.ae-cart-row')).toHaveCount(2);
  state.items[0].product_variants.stock_quantity = 1;
  await page.getByRole('button', { name: 'Increase quantity for French Door Refrigerator', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Only 1 available');
  expect(state.requests.filter((r) => r.path.endsWith('/cart_items') && r.method === 'PATCH')).toHaveLength(0);
  state.items[0].product_variants.stock_quantity = 0;
  await page.getByRole('button', { name: 'Refresh stock' }).click();
  await expect(page.getByRole('button', { name: 'Proceed to Checkout' })).toBeDisabled();
});

test('cart loading error can be retried', async ({ page }) => {
  const state = await installMock(page, { failCart: true }); await page.goto('/#cart');
  await expect(page.getByRole('alert')).toContainText('Cart temporarily unavailable');
  state.failCart = false; await page.getByRole('button', { name: 'Try again' }).click(); await expect(page.locator('.ae-cart-row')).toHaveCount(2);
});

test('address create edit default and delete use owned data and safe RPC', async ({ page }) => {
  const state = await installMock(page); await page.setViewportSize({ width: 1440, height: 1000 }); await page.goto('/#my-addresses');
  await expect(page.locator('.ae-address-card')).toHaveCount(2); await capture(page, 'addresses-desktop');
  const query = state.requests.find((r) => r.path.endsWith('/addresses') && r.method === 'GET'); expect(query.query).toContain(`user_id=eq.${userId}`);
  await page.getByRole('button', { name: 'Add address', exact: true }).click();
  await page.getByLabel('Recipient name').fill('New recipient'); await page.getByLabel('Phone number').fill('0550000000'); await page.getByLabel('Street address', { exact: true }).fill('Another Example Street'); await page.getByLabel('City', { exact: true }).fill('Riyadh');
  await page.getByRole('button', { name: 'Save address', exact: true }).click(); await expect(page.locator('.ae-address-card')).toHaveCount(3);
  const card = page.locator('.ae-address-card').filter({ hasText: 'New recipient' }); await card.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Recipient name').fill('Updated recipient'); await page.getByRole('button', { name: 'Save address', exact: true }).click(); await expect(page.getByText('Updated recipient', { exact: true })).toBeVisible();
  const patch = state.requests.find((r) => r.path.endsWith('/addresses') && r.method === 'PATCH'); expect(patch.query).toContain(`user_id=eq.${userId}`); expect(patch.body).not.toHaveProperty('is_default'); expect(patch.body).not.toHaveProperty('user_id');
  const updated = page.locator('.ae-address-card').filter({ hasText: 'Updated recipient' }); await updated.getByRole('button', { name: 'Set as default' }).click(); await expect(updated).toContainText('Default address');
  await updated.getByRole('button', { name: 'Delete', exact: true }).click(); await updated.getByRole('button', { name: 'Delete address', exact: true }).click(); await expect(page.locator('.ae-address-card')).toHaveCount(2);
  expect(state.requests.some((r) => r.path.endsWith('/ae_delete_address'))).toBe(true); expect(state.requests.some((r) => r.path.endsWith('/addresses') && r.method === 'DELETE')).toBe(false);
});

test('missing address migration reports unavailable without a fake success', async ({ page }) => {
  await installMock(page, { rpcMissing: true }); await page.goto('/#my-addresses');
  await page.getByRole('button', { name: 'Set as default' }).click(); await expect(page.getByRole('alert')).toContainText('not enabled yet');
  await expect(page.locator('.ae-address-card.is-default')).toContainText('Demo Customer');
});

test('account updates full_name only; payment page has no card inputs; drawer navigation', async ({ page }) => {
  const state = await installMock(page); await page.setViewportSize({ width: 1440, height: 1000 }); await page.goto('/#my-account');
  await expect(page.getByLabel('Full name')).toBeVisible(); await capture(page, 'account-desktop');
  await page.getByLabel('Full name').fill('Updated Name'); await page.getByRole('button', { name: 'Save changes' }).click(); await expect(page.getByText('Changes saved')).toBeVisible();
  expect(state.requests.find((r) => r.path.endsWith('/profiles') && r.method === 'PATCH').body).toEqual({ full_name: 'Updated Name' });
  await page.getByRole('button', { name: 'Open navigation menu' }).click(); await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Payment Settings', exact: true }).click(); await expect(page.getByRole('heading', { name: 'Payment Settings' })).toBeVisible();
  await expect(page.locator('main input')).toHaveCount(0); await capture(page, 'payments-desktop');
  await page.setViewportSize({ width: 390, height: 844 }); await noOverflow(page); await page.getByRole('button', { name: 'Open navigation menu' }).click();
  await capture(page, 'navigation-mobile'); await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).not.toBeVisible();
});

test('checkout selects saved address and submits once without inserting another address', async ({ page }) => {
  const state = await installMock(page); await page.setViewportSize({ width: 1440, height: 1100 }); await page.goto('/#checkout');
  await expect(page.locator('input[name="shipping-address"]:checked')).toHaveValue(addressId); await capture(page, 'checkout-desktop');
  await page.locator('input[name="shipping-address"]').nth(1).check();
  await page.getByRole('button', { name: 'Place pending order' }).dblclick();
  await expect(page.getByRole('heading', { name: 'Thank you for your order' })).toBeVisible();
  expect(state.orderPosts).toBe(1); expect(state.orderBody.addressId).toBe(state.addresses[1].id);
  expect(state.requests.filter((r) => r.path.endsWith('/addresses') && r.method === 'POST')).toHaveLength(0);
});

test('ambiguous order submission blocks retry and links to history', async ({ page }) => {
  const state = await installMock(page, { ambiguousOrder: true }); await page.goto('/#checkout'); await page.getByRole('button', { name: 'Place pending order' }).click();
  await expect(page.getByText(/The order status is uncertain/)).toBeVisible(); await expect(page.getByRole('button', { name: 'Place pending order' })).toBeDisabled(); expect(state.orderPosts).toBe(1);
});

test('signed-out cart redirects to login and returns after sign in', async ({ page }) => {
  await installMock(page, { signedIn: false }); await page.goto('/#cart'); await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
  await page.getByLabel('Email', { exact: true }).fill('demo@example.test'); await page.getByLabel('Password', { exact: true }).fill('test-password-only'); await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Shopping Cart', exact: true })).toBeVisible();
});

test('expired user session directs account mutation to login', async ({ page }) => {
  const state = await installMock(page); await page.goto('/#my-account'); await expect(page.getByLabel('Full name')).toBeVisible(); state.expired = true;
  await page.getByLabel('Full name').fill('New Name'); await page.getByRole('button', { name: 'Save changes' }).click(); await expect(page.getByRole('heading', { name: 'Welcome Back' })).toBeVisible();
});

test('seller retains dashboard and cannot access customer cart', async ({ page }) => {
  await installMock(page, { role: 'seller' }); await page.goto('/#seller-dashboard'); await expect(page.locator('.seller-dashboard')).toBeVisible();
  await page.goto('/#cart'); await expect(page.getByRole('heading', { name: 'Customer account required' })).toBeVisible();
});

test('mobile account addresses and checkout fit 320px with no page errors', async ({ page }) => {
  const errors = []; page.on('pageerror', (err) => errors.push(err.message)); await installMock(page); await page.setViewportSize({ width: 320, height: 800 });
  for (const route of ['my-account', 'my-addresses', 'checkout', 'cart', 'categories', 'payment-settings']) {
    await page.goto(`/#${route}`); await expect(page.locator('.ae-heading')).toBeVisible(); await noOverflow(page);
  }
  expect(errors).toEqual([]);
});
