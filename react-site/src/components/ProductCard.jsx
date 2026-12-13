import { fromPrice } from '../catalog.js';
import { money, tint } from '../utils.js';
import { CatIcon, Icon } from './Icons.jsx';

// תמונת המוצר, ואם אין תמונה - האייקון של הקטגוריה
export function Thumb({ p, i = 0, size = 56 }) {
  const src = p.images && p.images[i];
  return src
    ? <img src={src} alt={p.name} loading="lazy" decoding="async" />
    : <CatIcon id={p.cat.id} size={size} strokeWidth={1.2} className="ph-icon" />;
}

export function FromPrice({ p }) {
  const from = fromPrice(p);
  if (!from) return <small>המחיר לפי המפרט שתבחרו</small>;
  return (
    <>
      <small>החל מ-</small>
      <span className="now">{money(from.price)}</span>
      {from.old ? <span className="old">{money(from.old)}</span> : null}
    </>
  );
}

// כרטיס מוצר (בקטגוריה ובעמוד הבית)
export default function ProductCard({ p }) {
  return (
    <div className="product">
      <a href={`#/product/${p.id}`} className="product-img tinted" style={tint(p.cat.color)} tabIndex={-1} aria-hidden="true">
        {p.badge && <span className="sale-badge">{p.badge}</span>}
        <Thumb p={p} />
      </a>
      <div className="product-body">
        <span className="product-group">{p.group}</span>
        <h3><a href={`#/product/${p.id}`}>{p.name}</a></h3>
        <p>{p.short || ''}</p>
        <div className="product-foot">
          <div className="price"><FromPrice p={p} /></div>
          <a href={`#/product/${p.id}/order`} className="btn btn-primary btn-sm product-order" aria-label={`להזמנת ${p.name}`}>
            הזמנה <Icon name="arrow" size={16} />
          </a>
        </div>
      </div>
    </div>
  );
}
