import { useEffect, useId, useRef, useState } from 'react';
import {
  BLEED_MM, SAFE_MM, SIZE_PRESETS, loadFile, geometry, buildClosed, imageDpi, dpiLevel, mul,
} from '../impose/prepare.js';
import { MM, round } from '../impose/engine.js';
import { waHome } from '../utils.js';

// ===== סגירת קובץ לדפוס (ללקוחות) =====
// נכנסים בכתובת #/prepare. מעלים תמונה או PDF, בוחרים גודל מוצר,
// ומקבלים PDF סגור בגודל הנכון עם 3 מ"מ שולי חיתוך. הכול קורה בדפדפן.

const num = (v) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
const cm = (mm) => String(round(mm / 10, 2)); // מ"מ → טקסט בס"מ
const MAX_CM = 500;

export default function PreparePage() {
  const [src, setSrc] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [loading, setLoading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [size, setSize] = useState({ w: '', h: '' }); // ס"מ, כפי שהוקלד
  const [fit, setFit] = useState('cover');
  const [edge, setEdge] = useState('mirror');
  const fileInput = useRef(null);

  const item = src?.items[0];
  const fileTrim = item ? { w: (item.w - 2 * item.bleed) / MM, h: (item.h - 2 * item.bleed) / MM } : null; // מ"מ
  const landscape = item ? item.w > item.h : false;

  const openFile = async (file) => {
    if (!file) return;
    setLoading(true); setLoadError('');
    try {
      const loaded = await loadFile(file);
      setSrc(loaded);
      setFit('cover'); setEdge('mirror');
      // PDF: מתחילים מהגודל של הקובץ. תמונה: הלקוח בוחר גודל
      if (loaded.kind === 'pdf') {
        const it = loaded.items[0];
        setSize({ w: cm((it.w - 2 * it.bleed) / MM), h: cm((it.h - 2 * it.bleed) / MM) });
      } else {
        setSize({ w: '', h: '' });
      }
    } catch (e) {
      setLoadError(e.message || 'הקובץ לא נטען');
    }
    setLoading(false);
  };

  // ----- חישובים -----
  const wMM = num(size.w) * 10, hMM = num(size.h) * 10;
  const sizeOk = wMM >= 10 && hMM >= 10 && wMM <= MAX_CM * 10 && hMM <= MAX_CM * 10;
  const opt = { w: wMM, h: hMM, fit, edge };
  const g = item && sizeOk ? geometry(item, opt) : null;
  const aspectDiffers = item && sizeOk && Math.abs(Math.log((fileTrim.w / fileTrim.h) / (wMM / hMM))) > 0.01;
  const needsBleed = g && fit === 'cover' && g.fileBleedMM < BLEED_MM - 0.2;
  const pickPreset = (p) => {
    const [a, b] = landscape ? [Math.max(p.w, p.h), Math.min(p.w, p.h)] : [Math.min(p.w, p.h), Math.max(p.w, p.h)];
    setSize({ w: String(a), h: String(b) });
  };
  const presetOn = (p) => (num(size.w) === p.w && num(size.h) === p.h) || (num(size.w) === p.h && num(size.h) === p.w);
  const fileSizeOn = fileTrim && Math.abs(wMM - fileTrim.w) < 0.6 && Math.abs(hMM - fileTrim.h) < 0.6;

  // בדיקות שמוצגות ללקוח
  const checks = [];
  if (g) {
    checks.push({ ok: true, text: `גודל סופי ${cm(wMM)}×${cm(hMM)} ס"מ, ועוד ${BLEED_MM} מ"מ שולי חיתוך מכל צד (קובץ ${cm(g.PW / MM)}×${cm(g.PH / MM)} ס"מ)` });
    if (src.kind === 'image') {
      const dpi = imageDpi(g), level = dpiLevel(dpi, opt);
      checks.push(level === 'good'
        ? { ok: true, text: `רזולוציה ${dpi} DPI: מצוינת להדפסה` }
        : level === 'ok'
          ? { warn: true, text: `רזולוציה ${dpi} DPI: סבירה. ההדפסה עלולה להיראות מעט רכה. אם יש לכם תמונה גדולה יותר, עדיף להעלות אותה` }
          : { bad: true, text: `רזולוציה ${dpi} DPI: נמוכה מדי לגודל הזה. התמונה תיראה מטושטשת. העלו תמונה מקורית גדולה יותר או בחרו גודל קטן יותר` });
    } else {
      checks.push({ ok: true, text: 'קובץ PDF: הטקסט והגרפיקה נשמרים כמו שהם' });
      if (g.s > 1.3) checks.push({ warn: true, text: `העיצוב מוגדל פי ${round(g.s, 1)}. אם יש בו תמונות, הן עלולות להיראות פחות חדות` });
      if (src.items.length > 1) checks.push({ ok: true, text: `בקובץ ${src.items.length} עמודים. כולם ייסגרו לאותו גודל` });
    }
    if (g.fileBleedMM >= BLEED_MM - 0.2) checks.push({ ok: true, text: 'בקובץ כבר היו שולי חיתוך, והשתמשנו בהם' });
    else if (g.mirrored) checks.push({ warn: true, text: 'שולי החיתוך נוצרו בשיקוף של קצות העיצוב. בדקו בתצוגה שאין טקסט או פרט חשוב מחוץ לקו המקווקו' });
    if (g.cropped > 0.01) checks.push({ warn: true, text: `כ-${Math.max(1, Math.round(g.cropped * 100))}% מהעיצוב ייחתך בקצוות${fit === 'cover' && aspectDiffers ? ', כי הפרופורציה של הקובץ שונה מהמוצר' : ''}` });
    if (g.whiteSides) checks.push({ warn: true, text: 'הפרופורציה של הקובץ שונה מהמוצר, ולכן יהיו פסים לבנים בצדדים' });
  }

  // ----- יצירת הקובץ -----
  const settingsKey = JSON.stringify([src?.name, src?.items.length, wMM, hMM, fit, edge]);
  const [result, setResult] = useState(null); // { url, name, key }
  const [busy, setBusy] = useState(false);
  const [buildError, setBuildError] = useState('');
  useEffect(() => () => result && URL.revokeObjectURL(result.url), [result]);
  useEffect(() => { setResult(null); setBuildError(''); }, [src]);
  const stale = result && result.key !== settingsKey;

  const build = async () => {
    setBusy(true); setBuildError('');
    try {
      const bytes = await buildClosed(src, opt);
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
      const base = src.name.replace(/\.[^.]+$/, '');
      setResult({ url, name: `${base} - סגור לדפוס ${cm(wMM)}x${cm(hMM)}.pdf`, key: settingsKey });
    } catch (e) {
      console.error(e);
      setBuildError('לא הצלחתי להכין את הקובץ. ' + (e.message || ''));
    }
    setBusy(false);
  };

  return (
    <div className="container page-body admin impose prep">
      <div className="impose-head">
        <h1>סגירת קובץ לדפוס</h1>
        <p className="admin-hint">מעלים תמונה או PDF, בוחרים את גודל המוצר, ומקבלים קובץ PDF סגור בגודל המדויק עם {BLEED_MM} מ"מ שולי חיתוך, מוכן לשליחה אלינו.
          הקובץ לא עולה לאינטרנט. הכול נעשה במכשיר שלכם.</p>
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
                : <><strong>גררו לכאן תמונה או PDF</strong><span>JPG, PNG, WEBP או PDF · או לחצו לבחירת קובץ</span></>}
            </div>
            <input ref={fileInput} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp" hidden
              onChange={(e) => { openFile(e.target.files[0]); e.target.value = ''; }} />
            {loadError && <p className="admin-error" role="alert">{loadError}</p>}
            {src && (
              <p className="admin-hint">
                {src.kind === 'image'
                  ? <>תמונה {src.px.w.toLocaleString('he-IL')}×{src.px.h.toLocaleString('he-IL')} פיקסלים</>
                  : <>PDF · {src.items.length} {src.items.length === 1 ? 'עמוד' : 'עמודים'} · {cm(fileTrim.w)}×{cm(fileTrim.h)} ס"מ
                    {item.bleed > 0 && ` · כולל שולי חיתוך של ${round(item.bleed / MM, 1)} מ"מ`}</>}
              </p>
            )}
          </section>

          {/* 2. גודל */}
          <fieldset className="admin-box" disabled={!src}>
            <h2>2. הגודל הסופי של המוצר</h2>
            <div className="impose-chips">
              {src?.kind === 'pdf' && (
                <button type="button" className={`impose-chip${fileSizeOn ? ' on' : ''}`}
                  onClick={() => setSize({ w: cm(fileTrim.w), h: cm(fileTrim.h) })}>כמו בקובץ</button>
              )}
              {SIZE_PRESETS.map(p => (
                <button type="button" key={p.name} className={`impose-chip${!fileSizeOn && presetOn(p) ? ' on' : ''}`} onClick={() => pickPreset(p)}>
                  {p.name}{p.name !== `${p.w}×${p.h}` && !p.name.includes('×') ? <small> {p.w}×{p.h}</small> : null}
                </button>
              ))}
            </div>
            <div className="prep-size">
              <label>רוחב (ס"מ)
                <input type="number" min="1" max={MAX_CM} step="0.1" inputMode="decimal" value={size.w} onChange={e => setSize(s => ({ ...s, w: e.target.value }))} />
              </label>
              <button type="button" className="prep-swap" onClick={() => setSize(s => ({ w: s.h, h: s.w }))} aria-label="החלפה בין רוחב לגובה" title="לרוחב / לגובה">⇄</button>
              <label>גובה (ס"מ)
                <input type="number" min="1" max={MAX_CM} step="0.1" inputMode="decimal" value={size.h} onChange={e => setSize(s => ({ ...s, h: e.target.value }))} />
              </label>
            </div>
            {src && !sizeOk && (size.w || size.h) && <p className="admin-error">הזינו רוחב וגובה בין 1 ל-{MAX_CM} ס"מ</p>}
            {src && !size.w && !size.h && <p className="admin-hint">בחרו גודל מהרשימה או הקלידו את המידות.</p>}
          </fieldset>

          {/* 3. התאמה */}
          {g && (aspectDiffers || needsBleed) && (
            <fieldset className="admin-box">
              <h2>3. התאמה לגודל</h2>
              {aspectDiffers && (
                <>
                  <p className="impose-label">הפרופורציה של הקובץ שונה מהמוצר. מה עדיף?</p>
                  <div className="impose-chips">
                    <button type="button" className={`impose-chip${fit === 'cover' ? ' on' : ''}`} onClick={() => setFit('cover')}>למלא את כל המוצר (הקצוות ייחתכו)</button>
                    <button type="button" className={`impose-chip${fit === 'contain' ? ' on' : ''}`} onClick={() => setFit('contain')}>שכל העיצוב ייכנס (עם פסים לבנים)</button>
                  </div>
                </>
              )}
              {needsBleed && (
                <>
                  <p className="impose-label">איך ליצור את שולי החיתוך?</p>
                  <div className="impose-chips">
                    <button type="button" className={`impose-chip${edge === 'mirror' ? ' on' : ''}`} onClick={() => setEdge('mirror')}>שיקוף הקצוות (מומלץ)</button>
                    <button type="button" className={`impose-chip${edge === 'enlarge' ? ' on' : ''}`} onClick={() => setEdge('enlarge')}>הגדלה קלה של העיצוב</button>
                  </div>
                  <p className="admin-hint impose-small">
                    {edge === 'mirror'
                      ? 'העיצוב נשאר בגודל המדויק, והשוליים מתמלאים בהמשך של הקצוות.'
                      : `העיצוב מוגדל מעט כדי למלא גם את השוליים, ולכן כ-${BLEED_MM} מ"מ מכל צד שלו ייחתכו.`}
                  </p>
                </>
              )}
            </fieldset>
          )}
        </div>

        {/* תצוגה ובדיקות */}
        <div className="impose-side">
          <section className="admin-box" aria-live="polite">
            <h2>תצוגה מקדימה</h2>
            {!g && <p className="admin-hint">{src ? 'בחרו גודל כדי לראות איך הקובץ ייראה.' : 'העלו קובץ כדי להתחיל.'}</p>}
            {g && (
              <>
                <Preview src={src} item={item} g={g} />
                <ul className="prep-legend">
                  <li><span className="lg-trim" />קו החיתוך</li>
                  <li><span className="lg-safe" />אזור בטוח לטקסט</li>
                  <li><span className="lg-bleed" />שולי חיתוך (ייחתכו)</li>
                </ul>
                <ul className="prep-checks">
                  {checks.map(c => <li key={c.text} className={c.bad ? 'bad' : c.warn ? 'warn' : 'ok'}>{c.text}</li>)}
                </ul>
              </>
            )}
          </section>

          {g && (
            <section className="admin-box">
              <button type="button" className="btn btn-primary btn-lg btn-block" onClick={build} disabled={busy}>
                {busy ? 'מכין את הקובץ...' : stale ? 'עדכון הקובץ לפי ההגדרות החדשות' : result ? 'הכנה מחדש' : 'הכנת קובץ סגור'}
              </button>
              {buildError && <p className="admin-error" role="alert">{buildError}</p>}
              {result && (
                <>
                  <a className="btn btn-ghost btn-block" href={result.url} download={result.name}>הורדת הקובץ הסגור</a>
                  {stale && <p className="admin-error">שיניתם הגדרות. הקובץ להורדה עדיין לפי ההגדרות הקודמות.</p>}
                  <div className="impose-print-note">
                    <strong>מה עכשיו?</strong>
                    <ul>
                      <li>שמרו את הקובץ ושלחו לנו אותו בוואטסאפ או צרפו אותו להזמנה.</li>
                      <li>לפני השליחה פתחו אותו ובדקו שהכול נראה טוב.</li>
                    </ul>
                    <a href={waHome} className="btn btn-wa btn-sm" target="_blank" rel="noopener">שליחה בוואטסאפ</a>
                  </div>
                  {src.kind === 'pdf' && <iframe className="impose-frame" src={result.url} title="הקובץ הסגור" />}
                </>
              )}
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

// תצוגה של העמוד הסגור: העיצוב (כולל השיקוף בשוליים), קו חיתוך, אזור בטוח והאזור שייחתך
function Preview({ src, item, g }) {
  const id = useId().replace(/:/g, '');
  const { PW, PH, B, pw, ph, clipBox: c } = g;
  const S = SAFE_MM * MM;
  const toSvg = flipY(PH);
  const bounds = { x: 0, y: 0, w: item.w, h: item.h };
  const m = (M, inner) => mul(toSvg, mul(g.out, mul(M, inner)));
  const css = (a) => `matrix(${a.map(v => round(v, 4)).join(' ')})`;
  const fy = (y) => PH - y;
  return (
    <div className="prep-preview">
      <svg viewBox={`${-PW * 0.04} ${-PH * 0.04} ${PW * 1.08} ${PH * 1.08}`} role="img" aria-label="תצוגה מקדימה של הקובץ הסגור">
        <defs>
          <clipPath id={`c${id}`}><rect x={c.x0} y={fy(c.y1)} width={c.x1 - c.x0} height={c.y1 - c.y0} /></clipPath>
        </defs>
        <rect x="0" y="0" width={PW} height={PH} className="pv-paper" />
        <g clipPath={`url(#c${id})`}>
          {g.copies.map((M, k) => src.preview
            ? <image key={k} href={src.preview} x="0" y="0" width={bounds.w} height={bounds.h} preserveAspectRatio="none" transform={css(m(M, flipY(bounds.h)))} />
            : <rect key={k} x="0" y="0" width={bounds.w} height={bounds.h} className={k === g.copies.length - 1 ? 'pv-doc' : 'pv-doc pv-mirror'} transform={css(m(M, flipY(bounds.h)))} />)}
        </g>
        {!src.preview && <text x={PW / 2} y={PH / 2} className="pv-label" fontSize={Math.min(PW, PH) / 12}>העיצוב שלכם</text>}
        <path d={`M0 0H${PW}V${PH}H0Z M${B} ${B}V${B + ph}H${B + pw}V${B}Z`} className="pv-bleed" fillRule="evenodd" />
        <rect x={B} y={B} width={pw} height={ph} className="pv-trim" />
        {pw > 2 * S && ph > 2 * S && <rect x={B + S} y={B + S} width={pw - 2 * S} height={ph - 2 * S} className="pv-safe" />}
      </svg>
      {src.kind === 'pdf' && <p className="admin-hint impose-small">ב-PDF מוצג שרטוט בלבד. את התוצאה המלאה תראו אחרי הכנת הקובץ.</p>}
    </div>
  );
}

const flipY = (h) => [1, 0, 0, -1, 0, h];
