import ApplianceImage from './ApplianceImage';
import { money } from '../lib/commerce';
export default function ProductCard({ product, onAdd, busy }) {
  const available = product.product_variants?.some((v) => v.stock_quantity > 0);
  return <article className="product-card"><div className="product-image"><ApplianceImage src={product.image_url} alt={product.name} /></div><div className="product-info"><h3>{product.name}</h3><p>{product.description}</p><strong>{product.starting_price != null ? `From ${money(product.starting_price)}` : 'Price unavailable'}</strong><button type="button" onClick={() => onAdd(product)} disabled={!available || busy}>{busy ? 'Adding…' : available ? 'Add to Cart' : 'Out of stock'}</button></div></article>;
}
