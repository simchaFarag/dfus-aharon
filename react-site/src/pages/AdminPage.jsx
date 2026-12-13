import { useMemo, useState } from 'react';
import { ORDERS_SHEET_URL } from '../config.js';
import { adminCatalog, fromPrice, getCatalogPatch, saveCatalogPatchLocally, useCatalogVersion } from '../catalog.js';
import { useStore } from '../store.jsx';
import { money } from '../utils.js';

// ===== עמוד ניהול: הוספת מוצרים ועדכון מחירים =====
// נכנסים בכתובת #/admin (או "כניסת מנהל" בפוטר) עם הסיסמה שמוגדרת ב-google-sheets/orders.gs (ADMIN_PASSWORD).
// השינויים נשמרים בגוגל שיטס ומופיעים באתר לכל הגולשים. הקובץ public/js/catalog.js לא משתנה.

const PASS_KEY = 'adminPass';
const FIELDS = ['name', 'short', 'desc', 'badge', 'features', 'images', 'quantities', 'options', 'unitName', 'unitSingle', 'hidden'];
const NUM_KEYS = ['add', 'perUnit', 'x', 'perM2'];

async function api(action, body) {
  const res = await fetch(ORDERS_SHEET_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, ...body }),
  });
  return res.json();
}

const getPass = () => { try { return sessionStorage.getItem(PASS_KEY) || ''; } catch { return ''; } };
const setPass = (v) => { try { v ? sessionStorage.setItem(PASS_KEY, v) : sessionStorage.removeItem(PASS_KEY); } catch {} };

export default function AdminPage() {
  const [pass, setPassState] = useState(getPass);
  const login = (v) => { setPass(v); setPassState(v); };

  if (!ORDERS_SHEET_URL) {
    return (
      <div className="container page-body admin">
        <h1>ניהול מוצרים ומחירים</h1>
        <p className="admin-note">כדי להשתמש בעמוד הניהול צריך קודם לחבר את האתר לגוגל שיטס (ORDERS_SHEET_URL בקובץ src/config.js).
          ההוראות בקובץ google-sheets/README.txt.</p>
      </div>
    );
  }
  return pass ? <Dashboard pass={pass} onLogout={() => login('')} /> : <Login onLogin={login} />;
}

function Login({ onLogin }) {
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const res = await api('adminLogin', { password: pw });
      if (res.ok) onLogin(pw);
      else setError(res.error || 'הכניסה נכשלה');
    } catch {
      setError('אין חיבור לשרת. נסו שוב');
    }
    setBusy(false);
  };

  return (
    <div className="container page-body admin">
      <form className="admin-login" onSubmit={submit}>
        <h1>כניסת מנהל</h1>
        <label>סיסמה
          <input type="password" autoComplete="current-password" required value={pw} onChange={e => setPw(e.target.value)} autoFocus />
        </label>
        {error && <p className="admin-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block" disabled={busy}>{busy ? 'בודק...' : 'כניסה'}</button>
      </form>
    </div>
  );
}

function Dashboard({ pass, onLogout }) {
  const version = useCatalogVersion();
  const products = useMemo(() => adminCatalog(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const cats = useMemo(() => [...new Set(products.map(p => p.cat))], [products]);
  const [editing, setEditing] = useState(null); // מוצר בעריכה, או 'new'
  const [query, setQuery] = useState('');
  const [catFilter, setCatFilter] = useState('');

  if (editing) {
    const p = editing === 'new' ? null : products.find(x => x.id === editing);
    return <Editor key={editing} p={p} cats={cats} pass={pass} onDone={() => setEditing(null)} onLogout={onLogout} />;
  }

  const changes = getCatalogPatch().products;
  const base = new Set(adminCatalog({ products: {} }).map(p => p.id));
  const q = query.trim();
  const shown = products.filter(p => (!catFilter || p.cat.id === catFilter) && (!q || p.name.includes(q)));

  return (
    <div className="container page-body admin">
      <div className="admin-head">
        <h1>ניהול מוצרים ומחירים</h1>
        <div className="admin-actions">
          <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>+ הוספת מוצר</button>
          <button className="btn btn-ghost btn-sm" onClick={onLogout}>יציאה</button>
        </div>
      </div>

      <div className="admin-filters">
        <input type="search" placeholder="חיפוש מוצר..." value={query} onChange={e => setQuery(e.target.value)} aria-label="חיפוש מוצר" />
        <select value={catFilter} onChange={e => setCatFilter(e.target.value)} aria-label="קטגוריה">
          <option value="">כל הקטגוריות</option>
          {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <table className="admin-table">
        <thead><tr><th>מוצר</th><th>קטגוריה</th><th>החל מ-</th><th>סטטוס</th><th></th></tr></thead>
        <tbody>
          {shown.map(p => {
            const from = fromPrice(p);
            return (
              <tr key={p.id} className={p.hidden ? 'is-hidden' : ''}>
                <td><strong>{p.name}</strong></td>
                <td>{p.cat.name} › {p.group}</td>
                <td>{from ? money(from.price) : <small>ללא מחיר</small>}</td>
                <td>
                  {!base.has(p.id) && <span className="admin-tag new">נוסף באתר</span>}
                  {base.has(p.id) && changes[p.id] && <span className="admin-tag">עודכן</span>}
                  {p.hidden && <span className="admin-tag off">מוסתר</span>}
                </td>
                <td><button className="btn btn-ghost btn-sm" onClick={() => setEditing(p.id)}>עריכה</button></td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!shown.length && <p className="admin-note">לא נמצאו מוצרים</p>}
    </div>
  );
}

// ===== עריכת מוצר =====
const clone = (o) => JSON.parse(JSON.stringify(o));
const numOrEmpty = (v) => v === '' || v == null ? undefined : +v;

function toDraft(p, cats) {
  if (!p) {
    const cat = cats[0];
    return {
      id: 'p-' + Date.now().toString(36), cat: cat.id, group: cat.groups[0]?.name || '',
      name: '', short: '', desc: '', badge: '', features: '', images: '', unitName: 'יח׳', unitSingle: 'יחידה', hidden: false,
      quantities: [{ qty: 1, price: '' }], options: [],
    };
  }
  return {
    id: p.id, cat: p.cat.id, group: p.group,
    name: p.name, short: p.short || '', desc: p.desc || '', badge: p.badge || '',
    features: (p.features || []).join('\n'), images: (p.images || []).join('\n'),
    unitName: p.unitName, unitSingle: p.unitSingle, hidden: !!p.hidden,
    quantities: clone(p.quantities), options: clone(p.options),
  };
}

// הטיוטה בפורמט של הקטלוג. ערכים שלא נגעו בהם נשארים בדיוק כמו במקור.
function fromDraft(d) {
  const lines = (s) => s.split('\n').map(x => x.trim()).filter(Boolean);
  return {
    name: d.name.trim(), short: d.short.trim(), desc: d.desc.trim(), badge: d.badge.trim(),
    features: lines(d.features), images: lines(d.images),
    unitName: d.unitName.trim() || 'יח׳', unitSingle: d.unitSingle.trim() || 'יחידה', hidden: d.hidden,
    quantities: d.quantities.map(q => {
      const r = { ...q, qty: +q.qty, price: +q.price || 0 };
      if (numOrEmpty(q.old) === undefined) delete r.old; else r.old = +q.old;
      return r;
    }),
    options: d.options.map(g => ({
      ...g, name: g.name.trim(),
      choices: g.choices.map(c => {
        const r = { ...c, label: c.label.trim() };
        NUM_KEYS.forEach(k => { const v = numOrEmpty(c[k]); if (v === undefined) delete r[k]; else r[k] = v; });
        return r;
      }),
    })),
  };
}

function validate(d) {
  if (!d.name) return 'נא לכתוב שם מוצר';
  if (!d.group.trim()) return 'נא לכתוב שם קבוצה';
  if (!d.quantities.length) return 'צריך לפחות כמות אחת';
  if (d.quantities.some(q => !(q.qty >= 1) || !(q.price >= 0) || (q.old !== undefined && !(q.old >= 0)))) return 'יש כמות או מחיר לא תקינים';
  if (d.options.some(g => !g.name || !g.choices.length || g.choices.some(c => !c.label))) return 'לכל אפשרות צריך שם ולפחות בחירה אחת עם שם';
  if (d.options.some(g => g.choices.some(c => NUM_KEYS.some(k => c[k] !== undefined && !Number.isFinite(c[k]))))) return 'יש תוספת מחיר לא תקינה';
  return '';
}

function Editor({ p, cats, pass, onDone, onLogout }) {
  const { showToast } = useStore();
  const [d, setD] = useState(() => toDraft(p, cats));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const baseProduct = useMemo(() => p && adminCatalog({ products: {} }).find(x => x.id === p.id), [p]);
  const isNew = !baseProduct;
  const changed = !!(p && getCatalogPatch().products[p.id]);

  const set = (k, v) => setD(cur => ({ ...cur, [k]: v }));
  const setQty = (i, k, v) => set('quantities', d.quantities.map((q, j) => j === i ? { ...q, [k]: v } : q));
  const setGroup = (gi, g) => set('options', d.options.map((x, j) => j === gi ? g : x));
  const setChoice = (gi, ci, k, v) => {
    const g = d.options[gi];
    setGroup(gi, { ...g, choices: g.choices.map((c, j) => j === ci ? { ...c, [k]: v } : c) });
  };
  const cat = cats.find(c => c.id === d.cat);

  // שולח לשרת רק את מה שהשתנה לעומת הקובץ, כך שעדכונים עתידיים בקובץ ימשיכו לחול על השאר
  const save = async (remove = false) => {
    let data = null;
    if (!remove) {
      const full = fromDraft(d);
      const err = validate({ ...full, group: d.group });
      if (err) return setError(err);
      // המקור עובר את אותו עיבוד כמו הטיוטה, כדי להשוות בין דברים זהים
      const orig = isNew ? {} : fromDraft(toDraft(baseProduct));
      data = {};
      FIELDS.forEach(k => {
        if (isNew || JSON.stringify(full[k]) !== JSON.stringify(orig[k])) data[k] = full[k];
      });
      if (isNew || d.cat !== baseProduct.cat.id || d.group.trim() !== baseProduct.group) { data.cat = d.cat; data.group = d.group.trim(); }
      if (!Object.keys(data).length) data = null;
    }
    setBusy(true); setError('');
    try {
      const res = await api('saveProduct', { password: pass, id: d.id, data });
      if (res.unauthorized) { onLogout(); return showToast(res.error || 'צריך להיכנס מחדש'); }
      if (!res.ok) throw new Error(res.error);
      saveCatalogPatchLocally(res.patch);
      showToast(remove ? (isNew ? '✓ המוצר נמחק' : '✓ המוצר הוחזר למקור') : '✓ נשמר. השינוי מופיע באתר');
      onDone();
    } catch (err) {
      setError(err.message || 'השמירה נכשלה. נסו שוב');
      setBusy(false);
    }
  };

  return (
    <div className="container page-body admin">
      <div className="admin-head">
        <h1>{p ? `עריכה: ${p.name}` : 'מוצר חדש'}</h1>
        <div className="admin-actions">
          {p && !d.hidden && <a className="btn btn-ghost btn-sm" href={`#/product/${p.id}`} target="_blank" rel="noopener">צפייה באתר</a>}
          <button className="btn btn-ghost btn-sm" onClick={onDone}>חזרה לרשימה</button>
        </div>
      </div>

      <form className="admin-form" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <section className="admin-box">
          <h2>פרטי המוצר</h2>
          <div className="admin-grid">
            <label>שם המוצר *<input required value={d.name} onChange={e => set('name', e.target.value)} maxLength={120} /></label>
            <label>תווית (למשל "מבצע")<input value={d.badge} onChange={e => set('badge', e.target.value)} maxLength={30} /></label>
            <label>קטגוריה
              <select value={d.cat} onChange={e => { const c = cats.find(x => x.id === e.target.value); setD(cur => ({ ...cur, cat: c.id, group: c.groups[0]?.name || '' })); }}>
                {cats.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>קבוצה בתפריט (אפשר לכתוב חדשה)
              <input required list="admin-groups" value={d.group} onChange={e => set('group', e.target.value)} maxLength={60} />
              <datalist id="admin-groups">{cat?.groups.map(g => <option key={g.name} value={g.name} />)}</datalist>
            </label>
          </div>
          <label>תיאור קצר (בכרטיס המוצר)<input value={d.short} onChange={e => set('short', e.target.value)} maxLength={200} /></label>
          <label>תיאור מלא<textarea rows="3" value={d.desc} onChange={e => set('desc', e.target.value)} maxLength={3000} /></label>
          <div className="admin-grid">
            <label>יתרונות (שורה לכל יתרון)<textarea rows="3" value={d.features} onChange={e => set('features', e.target.value)} /></label>
            <label>תמונות (כתובת בכל שורה, למשל images/mug.jpg)<textarea rows="3" dir="ltr" value={d.images} onChange={e => set('images', e.target.value)} /></label>
            <label>שם היחידה ברבים (למשל יח׳, ספלים)<input value={d.unitName} onChange={e => set('unitName', e.target.value)} maxLength={20} /></label>
            <label>שם היחידה ביחיד (למשל יחידה, ספל)<input value={d.unitSingle} onChange={e => set('unitSingle', e.target.value)} maxLength={20} /></label>
          </div>
          <label className="admin-check"><input type="checkbox" checked={d.hidden} onChange={e => set('hidden', e.target.checked)} /> הסתרת המוצר מהאתר</label>
        </section>

        <section className="admin-box">
          <h2>כמויות ומחירים</h2>
          <p className="admin-hint">המחיר הוא לכל הכמות, כולל מע״מ. מחיר 0 = באתר יופיע "המחיר יישלח אליך". "מחיר לפני מבצע" מוצג מחוק.</p>
          <table className="admin-table admin-edit-table">
            <thead><tr><th>כמות</th><th>מחיר (₪)</th><th>מחיר לפני מבצע (₪)</th><th></th></tr></thead>
            <tbody>
              {d.quantities.map((q, i) => (
                <tr key={i}>
                  <td><input type="number" min="1" step="1" required value={q.qty} onChange={e => setQty(i, 'qty', e.target.value)} aria-label="כמות" /></td>
                  <td><input type="number" min="0" step="any" value={q.price} onChange={e => setQty(i, 'price', e.target.value)} aria-label="מחיר" /></td>
                  <td><input type="number" min="0" step="any" value={q.old ?? ''} onChange={e => setQty(i, 'old', e.target.value)} aria-label="מחיר לפני מבצע" /></td>
                  <td><button type="button" className="btn-link" onClick={() => set('quantities', d.quantities.filter((_, j) => j !== i))}>מחיקה</button></td>
                </tr>
              ))}
            </tbody>
          </table>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => set('quantities', [...d.quantities, { qty: '', price: '' }])}>+ כמות</button>
        </section>

        <section className="admin-box">
          <h2>אפשרויות ותוספות מחיר</h2>
          <p className="admin-hint">
            תוספת קבועה: מתווספת פעם אחת להזמנה · לכל יחידה: כפול הכמות · מכפיל: למשל 1.3 = 30% יותר · למ״ר: רק במידה מיוחדת.
            ריק = בלי תוספת. האפשרויות "קובץ להדפסה" ו"זמן הכנה" משותפות לכל המוצרים ומעודכנות בקובץ הקטלוג.
          </p>
          {d.options.map((g, gi) => (
            <div key={gi} className="admin-option">
              <div className="admin-option-head">
                <label>שם האפשרות<input required value={g.name} onChange={e => setGroup(gi, { ...g, name: e.target.value })} placeholder="למשל: גודל" maxLength={60} /></label>
                <button type="button" className="btn-link" onClick={() => set('options', d.options.filter((_, j) => j !== gi))}>מחיקת האפשרות</button>
              </div>
              <table className="admin-table admin-edit-table">
                <thead><tr><th>בחירה</th><th>תוספת קבועה</th><th>לכל יחידה</th><th>מכפיל</th>{g.choices.some(c => c.custom) && <th>למ״ר</th>}<th></th></tr></thead>
                <tbody>
                  {g.choices.map((c, ci) => (
                    <tr key={ci}>
                      <td><input required value={c.label} onChange={e => setChoice(gi, ci, 'label', e.target.value)} aria-label="שם הבחירה" maxLength={80} /></td>
                      {['add', 'perUnit', 'x'].map(k => (
                        <td key={k}><input type="number" step="any" value={c[k] ?? ''} onChange={e => setChoice(gi, ci, k, e.target.value)} aria-label={k} /></td>
                      ))}
                      {g.choices.some(x => x.custom) && (
                        <td>{c.custom && <input type="number" step="any" min="0" value={c.perM2 ?? ''} onChange={e => setChoice(gi, ci, 'perM2', e.target.value)} aria-label="מחיר למ״ר" />}</td>
                      )}
                      <td><button type="button" className="btn-link" onClick={() => setGroup(gi, { ...g, choices: g.choices.filter((_, j) => j !== ci) })}>מחיקה</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGroup(gi, { ...g, choices: [...g.choices, { label: '', add: 0 }] })}>+ בחירה</button>
            </div>
          ))}
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => set('options', [...d.options, { name: '', choices: [{ label: '', add: 0 }] }])}>+ אפשרות חדשה</button>
        </section>

        {error && <p className="admin-error" role="alert">{error}</p>}
        <div className="admin-save">
          <button type="submit" className="btn btn-primary" disabled={busy}>{busy ? 'שומר...' : 'שמירה'}</button>
          <button type="button" className="btn btn-ghost" onClick={onDone} disabled={busy}>ביטול</button>
          {p && isNew && (
            <button type="button" className="btn btn-ghost admin-danger" disabled={busy}
              onClick={() => confirm(`למחוק את "${p.name}"?`) && save(true)}>מחיקת המוצר</button>
          )}
          {p && !isNew && changed && (
            <button type="button" className="btn btn-ghost" disabled={busy}
              onClick={() => confirm('לבטל את כל השינויים שנעשו באתר במוצר הזה ולחזור לנתונים שבקובץ הקטלוג?') && save(true)}>החזרה למקור</button>
          )}
        </div>
      </form>
    </div>
  );
}
