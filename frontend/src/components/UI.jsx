import { ArrowLeft, CircleAlert, LoaderCircle } from 'lucide-react';

export function PageHeading({ eyebrow, title, description, onBack, backLabel = 'Back to shop', action }) {
  return <><button className="ae-back" type="button" onClick={onBack}><ArrowLeft size={16} />{backLabel}</button>
    <div className="ae-heading"><div><p className="ae-eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>{action}</div></>;
}
export function Loading({ label = 'Loading…' }) {
  return <div className="ae-loading" role="status"><LoaderCircle size={24} className="ae-spin" /><span>{label}</span></div>;
}
export function ErrorNotice({ message, onRetry }) {
  if (!message) return null;
  return <div className="ae-error" role="alert"><CircleAlert size={19} /><div>{message}{onRetry && <button type="button" className="ae-link" onClick={onRetry}>Try again</button>}</div></div>;
}
export function EmptyState({ icon: Icon, title, children, action, onAction }) {
  return <section className="ae-empty"><div className="ae-empty-icon"><Icon size={34} /></div><h2>{title}</h2><p>{children}</p>{action && <button className="ae-primary" type="button" onClick={onAction}>{action}</button>}</section>;
}
