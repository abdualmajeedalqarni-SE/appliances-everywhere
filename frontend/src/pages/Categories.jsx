import { ArrowUpRight, LayoutGrid } from 'lucide-react';
import ApplianceImage from '../components/ApplianceImage';
import { PageHeading, Loading, ErrorNotice, EmptyState } from '../components/UI';

const slugs = new Set(['refrigerators', 'freezers', 'washing-machines', 'dryers', 'dishwashers', 'ovens', 'microwaves', 'air-conditioners', 'cooktops', 'small-kitchen-appliances']);
function categoryImage(category) {
  const slug = (category.slug || category.name || '').toLowerCase().trim().replace(/[\s_]+/g, '-');
  return `${import.meta.env.BASE_URL}categories/${slugs.has(slug) ? slug : 'refrigerators'}.webp`;
}
export default function Categories({ categories, loading, error, onSelectCategory, onBack, onRetry }) {
  return <main className="ae-page">
    <PageHeading eyebrow="MADE FOR EVERYDAY LIVING" title="Shop by Category" description="The right appliances. For every corner of your home." onBack={onBack} />
    {loading ? <Loading label="Loading categories…" /> : error ? <ErrorNotice message={error} onRetry={onRetry} /> : categories.length === 0 ?
      <EmptyState icon={LayoutGrid} title="New categories are on the way">There are no categories available yet. Please check back later.</EmptyState> :
      <div className="ae-category-grid">{categories.map((category, index) => <button className="ae-category-card" type="button" key={category.id} onClick={() => onSelectCategory(category.id)}>
        <div className="ae-category-visual"><ApplianceImage src={categoryImage(category)} alt={category.name} /><span className="ae-category-number">{String(index + 1).padStart(2, '0')}</span></div>
        <div className="ae-category-copy"><div><h2>{category.name}</h2><span>Explore appliances</span></div><ArrowUpRight size={23} /></div>
      </button>)}</div>}
  </main>;
}
