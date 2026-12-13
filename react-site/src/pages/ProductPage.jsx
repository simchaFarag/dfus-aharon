import { useState } from 'react';
import { calcPrice, fromPrice, productOptions } from '../catalog.js';
import { useStore } from '../store.jsx';
import { money, scrollToId, tint, waLink } from '../utils.js';
import ProductCard, { Thumb } from '../components/ProductCard.jsx';
import { CatIcon, Icon, WaIcon } from '../components/Icons.jsx';

const choiceLabel = (c, cfg) => c.custom ? `${cfg.w}×${cfg.h} ס״מ` : c.label;
const clampCm = (v) => Math.min(1000, Math.max(0, +v || 0));

// ===== דוגמאות ואפשרויות למוצר =====
// לכל קבוצת אפשרויות של המוצר יש לשונית, ובה כרטיס דוגמה לכל אפשרות.
// אפשר להוסיף לאפשרות בקטלוג תמונה והסבר: { label: 'מט', image: 'images/mat.jpg', desc: '...' }
function Examples({ p, picks, onPick }) {
  const groups = p.options.map((g, gi) => ({ g, gi })).filter(({ g }) => g.choices.length > 1);
  const [tab, setTab] = useState(groups[0]?.gi);
  if (!groups.length) return null;

  return (
    <section className="pp-examples" id="examples">
      <h2>דוגמאות ואפשרויות ל{p.name}</h2>
      <p className="ex-sub">לחצו על דוגמה כדי לבחור אותה להזמנה</p>
      <div className="ex-tabs" role="tablist">
        {groups.map(({ g, gi }) => (
          <button key={gi} type="button" role="tab" aria-selected={gi === tab} className={gi === tab ? 'active' : ''}
            onClick={() => setTab(gi)}>
            {g.name} <small>({g.choices.length})</small>
          </button>
        ))}
      </div>
      {groups.map(({ g, gi }) => (
        <div key={gi} className="ex-grid" hidden={gi !== tab}>
          {g.choices.map((c, ci) => (
            <button key={ci} type="button" className={`ex-card${picks[gi] === ci ? ' selected' : ''}`} onClick={() => onPick(gi, ci)}>
              <span className="ex-visual tinted" style={tint(p.cat.color)}>
                {c.image
                  ? <img src={c.image} alt={c.label} />
                  : <><CatIcon id={p.cat.id} size={40} strokeWidth={1.2} className="ex-icon" /><span className="ex-tag">{c.label}</span></>}
              </span>
              <span className="ex-body">
                <strong>{c.label}</strong>
                {c.desc && <small>{c.desc}</small>}
                <span className="ex-cta">{picks[gi] === ci ? <><Icon name="check" size={14} strokeWidth={2.4} /> נבחר</> : 'בחירה באפשרות הזו'}</span>
              </span>
            </button>
          ))}
        </div>
      ))}
    </section>
  );
}

// ===== בחירת מפרט והוספה לסל =====
function Configurator({ p, picks, setPick }) {
  const { addItem, openPanel } = useStore();
  const groups = productOptions(p);
  const [qi, setQi] = useState(Math.min(2, p.quantities.length - 1));
  const [size, setSize] = useState({ w: '100', h: '100' });
  const [notes, setNotes] = useState('');

  const chosen = groups.map((g, gi) => g.choices[picks[gi]]);
  const custom = chosen.some(c => c.custom);
  const cfg = { w: custom ? clampCm(size.w) : 0, h: custom ? clampCm(size.h) : 0 };
  const m2 = (cfg.w * cfg.h) / 10000;
  const q = p.quantities[qi];
  const total = calcPrice(chosen, q, m2);
  const totalText = total ? money(total) : 'המחיר יישלח אליך';

  const submit = (e) => {
    e.preventDefault();
    const details = [`כמות: ${q.qty.toLocaleString('he-IL')} ${p.unitName}`,
      ...groups.map((g, gi) => `${g.name}: ${choiceLabel(chosen[gi], cfg)}`)];
    if (notes.trim()) details.push(`הערות: ${notes.trim()}`);
    addItem({
      key: p.id + '|' + details.join('|'),
      name: p.name, details, price: total,
      // הבחירות במספרים, כדי שהשרת יוכל לחשב את המחיר בעצמו לפני תשלום
      ref: { id: p.id, o: picks, q: qi, w: cfg.w, h: cfg.h },
      icon: p.cat.icon, catId: p.cat.id, color: p.cat.color, image: (p.images || [])[0] || '',
    });
    openPanel('cart');
  };

  return (
    <section className="pp-config" id="order">
      <h2>בחרו את המפרט שלכם</h2>
      <form className="pc-layout" onSubmit={submit}>
        <div className="pc-options">
          {groups.map((g, gi) => (
            <fieldset key={gi} className="pc-group">
              <legend>{g.name}</legend>
              <div className="pc-chips">
                {g.choices.map((c, ci) => (
                  <label key={ci} className="pc-chip">
                    <input type="radio" name={`o${gi}`} checked={picks[gi] === ci} onChange={() => setPick(gi, ci)} />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>
              {g.choices.some(c => c.custom) && (
                <div className="pc-custom" hidden={!custom}>
                  <label>רוחב (ס״מ)<input type="number" min="1" max="1000" value={size.w} onChange={e => setSize(s => ({ ...s, w: e.target.value }))} /></label>
                  <span>×</span>
                  <label>גובה (ס״מ)<input type="number" min="1" max="1000" value={size.h} onChange={e => setSize(s => ({ ...s, h: e.target.value }))} /></label>
                </div>
              )}
            </fieldset>
          ))}
          <fieldset className="pc-group">
            <legend>כמות ({p.unitName})</legend>
            <div className="pc-qty">
              {p.quantities.map((qq, i) => {
                const price = calcPrice(chosen, qq, m2);
                return (
                  <label key={i} className="pc-qtile">
                    <input type="radio" name="q" checked={qi === i} onChange={() => setQi(i)} />
                    <span><strong>{qq.qty.toLocaleString('he-IL')}</strong><small>{price ? money(price) : ''}</small></span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="pc-group">
            <legend>הערות להזמנה <small>(לא חובה)</small></legend>
            <textarea rows="2" placeholder="טקסט להדפסה, צבעים, בקשות מיוחדות..." value={notes} onChange={e => setNotes(e.target.value)} />
          </fieldset>
        </div>
        <aside className="pc-side">
          <div className="pc-summary">
            <h4>סיכום ההזמנה</h4>
            <ul>
              {groups.map((g, gi) => <li key={gi}><span>{g.name}</span><strong>{choiceLabel(chosen[gi], cfg)}</strong></li>)}
              <li><span>כמות</span><strong>{q.qty.toLocaleString('he-IL')} {p.unitName}</strong></li>
            </ul>
          </div>
          <div className="pc-price">
            <span>מחיר כולל מע״מ</span>
            <strong className={total ? '' : 'is-text'}>{totalText}</strong>
            <small>{total
              ? `${money(Math.round(total / q.qty * 100) / 100)} ל${p.unitSingle}`
              : 'אפשר להזמין עכשיו, ונחזור אליך עם מחיר מדויק'}</small>
          </div>
          <button type="submit" className="btn btn-primary btn-block btn-lg"><Icon name="cart" size={18} /> הוספה לסל</button>
        </aside>
        <div className="pc-mbar">
          <strong>{totalText}</strong>
          <button type="submit" className="btn btn-primary"><Icon name="cart" size={18} /> הוספה לסל</button>
        </div>
      </form>
    </section>
  );
}

export default function ProductPage({ p }) {
  const { showToast } = useStore();
  const [img, setImg] = useState(0);
  // מספר האפשרות שנבחרה בכל קבוצה (משותף לדוגמאות ולטופס ההזמנה)
  const [picks, setPicks] = useState(() => productOptions(p).map(() => 0));
  const setPick = (gi, ci) => setPicks(cur => cur.map((v, i) => i === gi ? ci : v));

  const images = p.images || [];
  const related = p.cat.groups.flatMap(g => g.products).filter(x => x !== p).slice(0, 4);

  return (
    <div className="container page-body">
      <nav className="crumbs crumbs-dark" aria-label="פירורי לחם"><a href="#">ראשי</a><span className="sep">/</span><a href={`#/cat/${p.cat.id}`}>{p.cat.name}</a><span className="sep">/</span><span>{p.name}</span></nav>

      <div className="pp-top">
        <div className="pp-gallery">
          <div className="pp-main tinted" style={tint(p.cat.color)}><Thumb p={p} i={img} size={120} /></div>
          {images.length > 1 && (
            <div className="pp-thumbs">
              {images.map((src, i) => (
                <button key={src} type="button" className={i === img ? 'active' : ''} onClick={() => setImg(i)}><img src={src} alt="" /></button>
              ))}
            </div>
          )}
        </div>
        <div className="pp-info">
          <div className="pp-meta">{p.badge && <span className="pp-badge">{p.badge}</span>}<span className="pp-group">{p.cat.name} · {p.group}</span></div>
          <h1>{p.name}</h1>
          <p className="pp-short">{p.short || ''}</p>
          <div className="pp-from"><FromPriceInline p={p} /></div>
          <p className="pp-desc">{p.desc || ''}</p>
          {p.features?.length > 0 && <ul className="pp-features">{p.features.map(f => <li key={f}>{f}</li>)}</ul>}
          <div className="pp-actions">
            <button type="button" className="btn btn-primary btn-lg" onClick={() => scrollToId('order')}>הדפיסו עכשיו <Icon name="arrow" size={18} /></button>
            {p.options.some(g => g.choices.length > 1) && (
              <button type="button" className="btn btn-line btn-lg" onClick={() => scrollToId('examples')}>דוגמאות ואפשרויות</button>
            )}
            <a href={waLink('שלום, יש לי שאלה על ' + p.name)} className="btn btn-text btn-lg" target="_blank" rel="noopener"><WaIcon size={18} /> שאלה בוואטסאפ</a>
          </div>
        </div>
      </div>

      <Examples p={p} picks={picks} onPick={(gi, ci) => {
        setPick(gi, ci);
        showToast(`✓ נבחר: ${productOptions(p)[gi].choices[ci].label}`);
      }} />

      <Configurator p={p} picks={picks} setPick={setPick} />

      {related.length > 0 && (
        <section className="cat-group">
          <h2>מוצרים נוספים ב{p.cat.name}</h2>
          <div className="product-grid">{related.map(x => <ProductCard key={x.id} p={x} />)}</div>
        </section>
      )}
    </div>
  );
}

// "החל מ-" בעמוד המוצר (עיצוב שונה מהכרטיס)
function FromPriceInline({ p }) {
  const from = fromPrice(p);
  if (!from) return 'המחיר מחושב לפי המפרט שתבחרו';
  return <>החל מ-<strong>{money(from.price)}</strong>{from.old ? <> <s>{money(from.old)}</s></> : null}</>;
}
