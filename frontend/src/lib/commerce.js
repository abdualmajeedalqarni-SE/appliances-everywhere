export const money = (value) => new Intl.NumberFormat('en-SA', {
  style: 'currency', currency: 'SAR', minimumFractionDigits: 2,
}).format(value);

export function lineIssue(item) {
  const variant = item.product_variants;
  const product = variant?.products;
  if (!variant || !product || variant.is_active === false || product.is_active === false || product.is_suspended) {
    return 'This appliance is no longer available. Please remove it from your cart.';
  }
  if (variant.price == null || !Number.isFinite(Number(variant.price)) || Number(variant.price) <= 0) return 'Price unavailable.';
  if (!Number.isInteger(item.quantity) || item.quantity < 1) return 'Invalid quantity.';
  if (!Number.isInteger(variant.stock_quantity) || variant.stock_quantity < 0) return 'Unable to verify stock.';
  if (variant.stock_quantity === 0) return 'Currently out of stock.';
  if (item.quantity > variant.stock_quantity) return `Only ${variant.stock_quantity} available. Please reduce the quantity.`;
  return '';
}

export function cartTotals(items) {
  const count = items.reduce((n, item) => n + (Number.isInteger(item.quantity) && item.quantity > 0 ? item.quantity : 0), 0);
  const cents = items.reduce((n, item) => {
    const price = Number(item.product_variants?.price);
    return n + (Number.isFinite(price) && price > 0 && Number.isInteger(item.quantity) && item.quantity > 0 ? Math.round(price * 100) * item.quantity : 0);
  }, 0);
  return { count, total: cents / 100, hasIssues: items.some((item) => Boolean(lineIssue(item))) };
}
