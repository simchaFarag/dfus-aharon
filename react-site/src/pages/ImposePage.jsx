import { useEffect, useMemo, useRef, useState } from 'react';
import {
  SHEET_PRESETS, PRODUCT_PRESETS, loadSource, detectBleed, trimSizeMM, pageSizeMM, fitScale,
  computeLayout, backRotation, designsOf, buildPdf, round,
} from '../impose/engine.js';

// ===== הכנת קובץ לדפוס (עימוד) =====
// נכנסים בכתובת #/impose. טוענים PDF/JPG/PNG, בוחרים גודל מוצר וגיליון,
// והכלי מסדר כמה שיותר עותקים על הגיליון, עם גלישה, סימני חיתוך וגב מיושר להדפסה דו-צדדית.
// הכול קורה בדפדפן. הקבצים לא עולים לשום שרת.

const PREFS_KEY = 'imposePrefs';
const loadPrefs = () => { try { return JSON.parse(localStorage.getItem(PREFS_KEY)) || {}; } catch { return {}; } };
const savePrefs = (p) => { try { localStorage.setItem(PREFS_KEY, JSON.stringify(p)); } catch {} };
const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const fmt = (n) => String(round(n, 1));

const DEFAULTS = {
  sheet: 'sra3', sheetW: '320', sheetH: '450', margin: '5', marks: true, flip: 'long', rotation: 'auto',
};

export default function ImposePage() {
  const [src, setSrc] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [s, setS] = useState(() => ({
    ...DEFAULTS, ...loadPrefs(),
    bleed: '3', productAuto: true, productW: '', productH: '', gap: '6', duplex: false, qty: '100', repeat: false,
  }));
  const set = (k, v) => setS(prev => ({ ...prev, [k]: v }));
  const fileInput = useRef(null);

  // שומרים את הגדרות הגיליון לפעם הבאה
  useEffect(() => {
    savePrefs({ sheet: s.sheet, sheetW: s.sheetW, sheetH: s.sheetH, margin: s.margin, marks: s.marks, flip: s.flip, rotation: s.rotation });
  }, [s.sheet, s.sheetW, s.sheetH, s.margin, s.marks, s.flip, s.rotation]);

  const openFile = async (file) => {
    if (!file) return;
    setLoading(true); setLoadError('');
    try {
      const loaded = await loadSource(file);
      const bleed = detectBleed(loaded);
      setSrc(loaded);
      setS(prev => ({
        ...prev, bleed: String(bleed), gap: String(round(bleed * 2, 1)), productAuto: true,
        duplex: loaded.pages.length === 2,
      }));
    } catch (e) {
      setLoadError(e.message || 'הקובץ לא נטען');
    }
    setLoading(false);
  };

  // ----- חישובים -----
  const bleed = Math.max(0, num(s.bleed));
  const page0 = src?.pages[0];
  const trim = page0 ? trimSizeMM(page0, bleed) : null;
  const product = s.productAuto && trim ? trim : { w: num(s.productW), h: num(s.productH) };
  const scale = trim && trim.w > 0 && trim.h > 0 && product.w > 0 && product.h > 0 ? fitScale(trim, product) : 1;
  const preset = SHEET_PRESETS.find(p => p.id === s.sheet);
  const sheet = preset ? { w: preset.w, h: preset.h, name: preset.name } : { w: num(s.sheetW), h: num(s.sheetH), name: `${num(s.sheetW)}x${num(s.sheetH)}mm` };
  const layoutBleed = round(bleed * scale, 2);

  const layout = useMemo(() => (trim && product.w > 0 && product.h > 0 && sheet.w > 0 && sheet.h > 0) ? computeLayout({
    sheetW: sheet.w, sheetH: sheet.h, itemW: product.w, itemH: product.h, bleed: layoutBleed,
    gap: Math.max(0, num(s.gap)), margin: Math.max(0, num(s.margin)), marks: s.marks, rotation: s.rotation,
  }) : null, [trim?.w, trim?.h, product.w, product.h, sheet.w, sheet.h, layoutBleed, s.gap, s.margin, s.marks, s.rotation]); // eslint-disable-line react-hooks/exhaustive-deps

  const designs = src ? designsOf(src, s.duplex) : [];
  const qty = Math.max(0, Math.round(num(s.qty)));
  const sheetsPer = layout?.count ? Math.ceil(qty / layout.count) : 0;
  const backRot = layout ? backRotation(layout.rot, s.flip, sheet.w, sheet.h) : 0;

  const warnings = [];
  if (src && trim) {
    if (trim.w <= 0 || trim.h <= 0) warnings.push('הגלישה גדולה מהעמוד. בדקו את מידת הגלישה');
    if (bleed === 0) warnings.push('בקובץ אין גלישה. אם יש רקע או תמונה עד הקצה, עלול להופיע פס לבן בחיתוך');
    if (scale !== 1) warnings.push(`גודל הקובץ (${fmt(trim.w)}×${fmt(trim.h)}) שונה מגודל המוצר, ולכן הוא ${scale > 1 ? 'יוגדל' : 'יוקטן'} ל-${Math.round(scale * 100)}%`);
    if (scale !== 1 && Math.abs(product.w / product.h - trim.w / trim.h) > 0.02) warnings.push('הפרופורציה של הקובץ שונה מהמוצר, ולכן חלק מהשוליים של העיצוב ייחתכו');
    const sizes = new Set(src.pages.map(p => { const z = pageSizeMM(p); return `${Math.round(z.w)}x${Math.round(z.h)}`; }));
    if (sizes.size > 1) warnings.push('בקובץ יש עמודים בגדלים שונים. הסידור מחושב לפי העמוד הראשון');
    if (s.duplex && src.pages.length % 2) warnings.push('מספר העמודים אי-זוגי, ולכן הגב של העיצוב האחרון יישאר ריק');
    if (layout && layout.count === 0) warnings.push('המוצר לא נכנס בגיליון. נסו גיליון גדול יותר, שוליים קטנים יותר או בלי סימני חיתוך');
  }

  // ----- יצירת הקובץ -----
  const settingsKey = JSON.stringify([src?.name, src?.pages.length, bleed, product, sheet, s.gap, s.margin, s.marks, s.rotation, s.duplex, s.flip, s.repeat, qty]);
  const [result, setResult] = useState(null); // { url, name, key }
  const [busy, setBusy] = useState(false);
  const [buildError, setBuildError] = useState('');
  useEffect(() => () => result && URL.revokeObjectURL(result.url), [result]);
  useEffect(() => { setResult(null); setBuildError(''); }, [src]);

  const build = async () => {
    setBusy(true); setBuildError('');
    try {
      const bytes = await buildPdf(src, {
        sheetW: sheet.w, sheetH: sheet.h, sheetName: sheet.name, bleed, productW: fmt(product.w), productH: fmt(product.h),
        scale, duplex: s.duplex, flip: s.flip, marks: s.marks, copies: s.repeat ? sheetsPer : 1,
      }, layout);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const base = src.name.replace(/\.[^.]+$/, '');
      setResult({ url, name: `${base} - להדפסה ${sheet.name}.pdf`, key: settingsKey });
    } catch (e) {
      console.error(e);
      setBuildError('לא הצלחתי להכין את הקובץ. ' + (e.message || ''));
    }
    setBusy(false);
  };

  const orient = (p) => (trim && trim.w > trim.h) === (p.w > p.h) ? p : { w: p.h, h: p.w };
  const pickProduct = (p) => { const o = orient(p); setS(prev => ({ ...prev, productAuto: false, productW: String(o.w), productH: String(o.h) })); };
  const editProduct = (k, v) => setS(prev => ({
    ...prev, productAuto: false,
    productW: prev.productAuto ? String(product.w) : prev.productW,
    productH: prev.productAuto ? String(product.h) : prev.productH,
    [k]: v,
  }));
  const stale = result && result.key !== settingsKey;

  return (
    <div className="container page-body admin impose">
      <div className="impose-head">
        <h1>הכנת קובץ לדפוס</h1>
        <p className="admin-hint">טוענים קובץ, בוחרים גודל מוצר וגיליון, ומקבלים PDF סגור עם סימני חיתוך, מוכן להדפסה.
          הקובץ לא עולה לאינטרנט. הכול נעשה במחשב שלכם.</p>
      </div>

      <div className="impose-grid">
        <div className="impose-settings">
          {/* 1. קובץ */}
          <section className="admin-box">
            <h2>1. הקובץ</h2>
            <div
              className={`impose-drop${dragging ? ' over' : ''}`}
              onClick={() => fileInput.current.click()}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), fileInput.current.click())}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => { e.preventDefault(); setDragging(false); openFile(e.dataTransfer.files[0]); }}
              role="button" tabIndex={0}
            >
              {loading ? 'טוען...' : src ? <><strong>{src.name}</strong><span>לחצו או גררו לכאן כדי להחליף קובץ</span></>
                : <><strong>גררו לכאן קובץ PDF, JPG או PNG</strong><span>או לחצו לבחירת קובץ</span></>}
            </div>
            <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png" hidden
              onChange={(e) => { openFile(e.target.files[0]); e.target.value = ''; }} />
            {loadError && <p className="admin-error" role="alert">{loadError}</p>}
            {src && page0 && (
              <p className="admin-hint">
                {src.pages.length} {src.pages.length === 1 ? 'עמוד' : 'עמודים'} · גודל עמוד {fmt(pageSizeMM(page0).w)}×{fmt(pageSizeMM(page0).h)} מ"מ
                {src.isImage && ' · תמונה (לפי 300 DPI)'}
              </p>
            )}
          </section>

          {/* 2. מוצר */}
          <fieldset className="admin-box" disabled={!src}>
            <h2>2. המוצר</h2>
            <div className="admin-grid">
              <label>גלישה בקובץ (מ"מ)
                <input type="number" min="0" step="0.5" inputMode="decimal" value={s.bleed} onChange={e => set('bleed', e.target.value)} />
              </label>
              <label>גודל חיתוך בקובץ
                <input readOnly value={trim ? `${fmt(trim.w)} × ${fmt(trim.h)} מ"מ` : ''} />
              </label>
            </div>
            <p className="impose-label">גודל סופי של המוצר</p>
            <div className="impose-chips">
              <button type="button" className={`impose-chip${s.productAuto ? ' on' : ''}`} onClick={() => set('productAuto', true)}>לפי הקובץ</button>
              {PRODUCT_PRESETS.map(p => {
                const o = orient(p);
                const on = !s.productAuto && num(s.productW) === o.w && num(s.productH) === o.h;
                return <button type="button" key={p.name} className={`impose-chip${on ? ' on' : ''}`} onClick={() => pickProduct(p)}>{p.name}</button>;
              })}
            </div>
            <div className="admin-grid">
              <label>רוחב (מ"מ)
                <input type="number" min="1" step="0.5" inputMode="decimal" value={s.productAuto ? (trim ? fmt(trim.w) : '') : s.productW} onChange={e => editProduct('productW', e.target.value)} />
              </label>
              <label>גובה (מ"מ)
                <input type="number" min="1" step="0.5" inputMode="decimal" value={s.productAuto ? (trim ? fmt(trim.h) : '') : s.productH} onChange={e => editProduct('productH', e.target.value)} />
              </label>
            </div>
          </fieldset>

          {/* 3. גיליון */}
          <fieldset className="admin-box" disabled={!src}>
            <h2>3. הגיליון</h2>
            <label>גודל גיליון
              <select value={s.sheet} onChange={e => set('sheet', e.target.value)}>
                {SHEET_PRESETS.map(p => <option key={p.id} value={p.id}>{p.name} ({p.w}×{p.h} מ"מ)</option>)}
                <option value="custom">אחר: מידות חופשיות</option>
              </select>
            </label>
            {s.sheet === 'custom' && (
              <div className="admin-grid">
                <label>רוחב גיליון (מ"מ)<input type="number" min="1" inputMode="decimal" value={s.sheetW} onChange={e => set('sheetW', e.target.value)} /></label>
                <label>גובה גיליון (מ"מ)<input type="number" min="1" inputMode="decimal" value={s.sheetH} onChange={e => set('sheetH', e.target.value)} /></label>
              </div>
            )}
            <div className="admin-grid">
              <label>שוליים שהמכונה לא מדפיסה (מ"מ)
                <input type="number" min="0" step="0.5" inputMode="decimal" value={s.margin} onChange={e => set('margin', e.target.value)} />
              </label>
              <label>מרווח בין עותקים (מ"מ)
                <input type="number" min="0" step="0.5" inputMode="decimal" value={s.gap} onChange={e => set('gap', e.target.value)} />
              </label>
            </div>
            <p className="admin-hint impose-small">מרווח 0 = חיתוך משותף (חוסך נייר). מרווח של פעמיים הגלישה = כל עותק עם גלישה מלאה משלו.</p>
            <label>כיוון העותקים
              <select value={s.rotation} onChange={e => set('rotation', e.target.value)}>
                <option value="auto">אוטומטי: מה שמכניס הכי הרבה</option>
                <option value="0">ישר</option>
                <option value="90">מסובב 90°</option>
              </select>
            </label>
            <label className="admin-check"><input type="checkbox" checked={s.marks} onChange={e => set('marks', e.target.checked)} /> סימני חיתוך</label>
          </fieldset>

          {/* 4. הדפסה */}
          <fieldset className="admin-box" disabled={!src}>
            <h2>4. הדפסה וכמות</h2>
            <div className="impose-chips">
              <button type="button" className={`impose-chip${!s.duplex ? ' on' : ''}`} onClick={() => set('duplex', false)}>חד-צדדי</button>
              <button type="button" className={`impose-chip${s.duplex ? ' on' : ''}`} onClick={() => set('duplex', true)}>דו-צדדי</button>
            </div>
            {s.duplex && (
              <>
                <p className="admin-hint impose-small">עמוד 1 בקובץ = חזית, עמוד 2 = גב{src?.pages.length > 2 ? ' (וכך הלאה בזוגות: 3-4, 5-6...)' : ''}.</p>
                <label>היפוך הדף במדפסת
                  <select value={s.flip} onChange={e => set('flip', e.target.value)}>
                    <option value="long">על הצלע הארוכה (רגיל)</option>
                    <option value="short">על הצלע הקצרה</option>
                  </select>
                </label>
              </>
            )}
            <label>כמות עותקים בהזמנה{designs.length > 1 ? ' (לכל עיצוב)' : ''}
              <input type="number" min="1" inputMode="numeric" value={s.qty} onChange={e => set('qty', e.target.value)} />
            </label>
            <label className="admin-check"><input type="checkbox" checked={s.repeat} onChange={e => set('repeat', e.target.checked)} /> לשכפל את הגיליון בקובץ לפי הכמות (במקום להגדיר מספר עותקים במדפסת)</label>
          </fieldset>
        </div>

        {/* תצוגה וסיכום */}
        <div className="impose-side">
          <section className="admin-box impose-summary" aria-live="polite">
            <h2>סיכום</h2>
            {!src && <p className="admin-hint">טענו קובץ כדי לראות כמה עותקים נכנסים בגיליון.</p>}
            {layout && layout.count > 0 && (
              <>
                <div className="impose-stats">
                  <div><strong>{layout.count}</strong><span>עותקים בגיליון</span></div>
                  <div><strong>{sheetsPer * designs.length}</strong><span>גיליונות להדפסה</span></div>
                  <div><strong>{Math.round(layout.used * 100)}%</strong><span>ניצול הנייר</span></div>
                </div>
                <ul className="impose-facts">
                  <li>{layout.cols} × {layout.rows} עותקים{layout.rot ? ', מסובבים 90°' : ''} על {sheet.name} ({fmt(sheet.w)}×{fmt(sheet.h)} מ"מ)</li>
                  <li>גודל מוצר {fmt(product.w)}×{fmt(product.h)} מ"מ{layoutBleed > 0 ? `, גלישה ${fmt(layoutBleed)} מ"מ` : ''}</li>
                  {qty > 0 && <li>להזמנה של {qty.toLocaleString('he-IL')}{designs.length > 1 ? ` מכל אחד מ-${designs.length} העיצובים` : ''}: {sheetsPer * designs.length} גיליונות{s.duplex ? ' דו-צדדיים' : ''}. יוצאים {(sheetsPer * layout.count).toLocaleString('he-IL')} עותקים{sheetsPer * layout.count > qty ? ` (${sheetsPer * layout.count - qty} עודפים)` : ''}</li>}
                  {s.rotation !== 'auto' && layout.other > layout.count && <li>בכיוון השני נכנסים {layout.other} עותקים</li>}
                </ul>
              </>
            )}
            {warnings.length > 0 && <ul className="impose-warn">{warnings.map(w => <li key={w}>{w}</li>)}</ul>}
          </section>

          {layout && layout.count > 0 && (
            <section className="admin-box">
              <h2>שרטוט הגיליון</h2>
              <div className="impose-previews">
                <SheetSketch sheet={sheet} layout={layout} rot={layout.rot} marks={s.marks} label="חזית" />
                {s.duplex && <SheetSketch sheet={sheet} layout={layout} rot={backRot} marks={s.marks} label="גב" />}
              </div>
              <p className="admin-hint impose-small">החץ מראה איפה הצד העליון של העיצוב.</p>
            </section>
          )}

          {layout && layout.count > 0 && (
            <section className="admin-box">
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={build} disabled={busy}>
                {busy ? 'מכין את הקובץ...' : result && !stale ? 'הכנה מחדש' : stale ? 'עדכון הקובץ לפי ההגדרות החדשות' : 'הכנת הקובץ להדפסה'}
              </button>
              {buildError && <p className="admin-error" role="alert">{buildError}</p>}
              {result && (
                <>
                  <a className="btn btn-ghost btn-block" href={result.url} download={result.name}>הורדת הקובץ</a>
                  {stale && <p className="admin-error">שיניתם הגדרות. הקובץ למטה עדיין לפי ההגדרות הקודמות.</p>}
                  <div className="impose-print-note">
                    <strong>בהדפסה:</strong>
                    <ul>
                      <li>גודל נייר {sheet.name}, הדפסה ב"גודל בפועל" (100%), בלי "התאם לעמוד"</li>
                      {s.duplex && <li>דו-צדדי, היפוך על הצלע ה{s.flip === 'long' ? 'ארוכה' : 'קצרה'}</li>}
                      <li>{s.repeat ? 'עותק אחד של הקובץ (הגיליונות כבר משוכפלים)' : `מספר עותקים: ${sheetsPer}`}</li>
                    </ul>
                  </div>
                  <iframe className="impose-frame" src={result.url} title="תצוגה מקדימה של הקובץ להדפסה" />
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

// שרטוט הגיליון: עותקים, גלישה, סימני חיתוך וחץ לכיוון העליון של העיצוב
function SheetSketch({ sheet, layout, rot, marks, label }) {
  const H = sheet.h, fy = (y) => H - y; // ב-PDF ציר Y עולה, ב-SVG יורד
  const { x0, y0, gw, gh } = layout.grid;
  const o = layout.markOff, len = layout.markLen;
  const arrow = Math.min(layout.cw, layout.ch) * 0.28;
  return (
    <figure className="impose-sketch">
      <svg viewBox={`-2 -2 ${sheet.w + 4} ${sheet.h + 4}`} role="img" aria-label={`${label}: ${layout.count} עותקים בגיליון`}>
        <rect x="0" y="0" width={sheet.w} height={sheet.h} className="sk-sheet" />
        {layout.cells.map((c, i) => (
          <g key={i}>
            <rect x={c.x - c.ext.l} y={fy(c.y + c.h + c.ext.t)} width={c.w + c.ext.l + c.ext.r} height={c.h + c.ext.b + c.ext.t} className="sk-bleed" />
            <rect x={c.x} y={fy(c.y + c.h)} width={c.w} height={c.h} className="sk-cell" />
            <path
              d={`M 0 ${-arrow / 2} L ${arrow / 2.6} ${arrow / 4} L ${-arrow / 2.6} ${arrow / 4} Z`}
              transform={`translate(${c.x + c.w / 2} ${fy(c.y + c.h / 2)}) rotate(${-rot})`}
              className="sk-arrow"
            />
          </g>
        ))}
        {marks && layout.xs.flatMap(x => [
          <line key={`b${x}`} x1={x} x2={x} y1={fy(y0 - o)} y2={fy(y0 - o - len)} className="sk-mark" />,
          <line key={`t${x}`} x1={x} x2={x} y1={fy(y0 + gh + o)} y2={fy(y0 + gh + o + len)} className="sk-mark" />,
        ])}
        {marks && layout.ys.flatMap(y => [
          <line key={`l${y}`} y1={fy(y)} y2={fy(y)} x1={x0 - o} x2={x0 - o - len} className="sk-mark" />,
          <line key={`r${y}`} y1={fy(y)} y2={fy(y)} x1={x0 + gw + o} x2={x0 + gw + o + len} className="sk-mark" />,
        ])}
      </svg>
      <figcaption>{label}</figcaption>
    </figure>
  );
}
