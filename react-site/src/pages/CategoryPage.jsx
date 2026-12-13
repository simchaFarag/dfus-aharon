import { scrollToId, tint } from '../utils.js';
import ProductCard from '../components/ProductCard.jsx';
import QuoteCta from '../components/QuoteCta.jsx';

// עמוד קטגוריה: באנר כהה עם כותרת, מוצרים, גלריית עבודות ופס "נשמח לייעץ"
// תמונת רקע לבאנר: hero בקטגוריה (בקובץ public/js/catalog.js). בלי תמונה - רקע כהה עם רשת נקודות.
// גלריית עבודות: gallery: ['images/work-1.jpg', ...] בקטגוריה. בלי תמונות - הגלריה לא מוצגת.
export default function CategoryPage({ c }) {
  const gallery = c.gallery || [];
  return (
    <>
      <section className={`cat-hero${c.hero ? ' has-photo' : ''}`} style={{ ...tint(c.color), ...(c.hero ? { '--hero-img': `url("${c.hero}")` } : {}) }}>
        <div className="container cat-hero-inner">
          <nav className="crumbs crumbs-light" aria-label="פירורי לחם"><a href="#">ראשי</a><span className="sep">/</span><span>{c.name}</span></nav>
          <h1>{c.name}</h1>
          {c.groups.length > 1 && (
            <div className="group-jump group-jump-dark">
              {c.groups.map((g, i) => (
                <button key={g.name} type="button" onClick={() => scrollToId(`group-${i}`)}>
                  {g.name} <small>{g.products.length}</small>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="container page-body">
        {c.desc && (
          <div className="cat-intro">
            <span className="cat-intro-dot" aria-hidden="true"></span>
            <p>{c.desc}</p>
          </div>
        )}

        {c.groups.map((g, i) => (
          <section key={g.name} className="cat-group" id={`group-${i}`}>
            <h2>{g.name}</h2>
            <div className="product-grid">{g.products.map(p => <ProductCard key={p.id} p={p} />)}</div>
          </section>
        ))}

        {gallery.length > 0 && (
          <section className="cat-gallery" aria-labelledby="gallery-title">
            <h2 id="gallery-title">מהעבודות שלנו</h2>
            <div className="masonry">
              {gallery.map((src, i) => (
                <a key={src} href={src} target="_blank" rel="noopener" className="masonry-item">
                  <img src={src} alt={`${c.name} - עבודה ${i + 1}`} loading="lazy" decoding="async" />
                </a>
              ))}
            </div>
          </section>
        )}
      </div>

      <QuoteCta />
    </>
  );
}
