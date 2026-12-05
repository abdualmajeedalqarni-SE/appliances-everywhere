import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cartTotals, lineIssue } from '../src/lib/commerce.js';
const item = (price, quantity, stock = 8) => ({ quantity, product_variants: { price, stock_quantity: stock, is_active: true, products: { is_active: true, is_suspended: false } } });
test('money uses cents to avoid floating point accumulation', () => { assert.deepEqual(cartTotals([item('0.10', 3), item('0.20', 1)]), { count: 4, total: .5, hasIssues: false }); });
test('quantity exceeding available stock is invalid', () => { assert.match(lineIssue(item(10, 4, 2)), /Only 2/); });
test('missing variants and products fail closed', () => { assert.match(lineIssue({ quantity: 1 }), /no longer available/); assert.match(lineIssue({ quantity: 1, product_variants: { price: 2 } }), /no longer available/); });
test('inactive, suspended, out of stock and invalid price disable checkout', () => {
 const a = item(10, 1); a.product_variants.is_active = false; assert.ok(lineIssue(a));
 const b = item(10, 1); b.product_variants.products.is_suspended = true; assert.ok(lineIssue(b));
 for (const value of [item(10, 1, 0), item(null, 1), item('NaN', 1), item(10, -1), item(10, 1.5), item(10, 1, null)]) assert.ok(lineIssue(value));
});
test('empty and malformed cart totals remain finite', () => { assert.deepEqual(cartTotals([]), { count: 0, total: 0, hasIssues: false }); assert.deepEqual(cartTotals([item(10, NaN), item(10, -1)]), { count: 0, total: 0, hasIssues: true }); });
