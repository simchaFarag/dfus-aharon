// ===== מנוע העימוד: מסדר עותקים של הקובץ על גיליון, עם גלישה וסימני חיתוך =====
// כל המידות כאן במילימטרים. הכול רץ בדפדפן, והקבצים לא נשלחים לשום שרת.
import {
  PDFDocument, PDFName, StandardFonts, cmyk, degrees,
  pushGraphicsState, popGraphicsState, rectangle, clip, endPath,
} from 'pdf-lib';

export const MM = 72 / 25.4; // נקודות PDF במילימטר
const toMM = (pt) => pt / MM;
export const round = (n, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

// גדלי גיליון. אפשר להוסיף כאן גודל קבוע של המכונה שלכם
export const SHEET_PRESETS = [
  { id: 'sra3', name: 'SRA3', w: 320, h: 450 },
  { id: '33x48', name: '33×48', w: 330, h: 480 },
  { id: 'a3plus', name: 'A3+', w: 329, h: 483 },
  { id: 'a3', name: 'A3', w: 297, h: 420 },
  { id: 'sra4', name: 'SRA4', w: 225, h: 320 },
  { id: 'a4', name: 'A4', w: 210, h: 297 },
  { id: '35x50', name: '35×50', w: 350, h: 500 },
  { id: '50x70', name: '50×70', w: 500, h: 700 },
];

// גדלי מוצר נפוצים (רוחב × גובה במצב שוכב/עומד לפי הקובץ)
export const PRODUCT_PRESETS = [
  { name: 'כרטיס ביקור 9×5', w: 90, h: 50 },
  { name: 'כרטיס ביקור 8.5×5.5', w: 85, h: 55 },
  { name: 'A6', w: 105, h: 148 },
  { name: 'A5', w: 148, h: 210 },
  { name: 'A4', w: 210, h: 297 },
  { name: 'DL', w: 99, h: 210 },
  { name: '10×15', w: 100, h: 150 },
  { name: '13×18', w: 130, h: 180 },
  { name: '15×15', w: 150, h: 150 },
];

const MARK_LEN = 5;       // אורך סימן חיתוך
const MARK_MIN_OFFSET = 2; // מרחק מינימלי של הסימן מקו החיתוך
const IMAGE_DPI = 300;     // תמונות נטענות לפי 300 DPI

// ---------- טעינת קובץ ----------
export async function loadSource(file) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  const isPng = file.type === 'image/png' || /\.png$/i.test(file.name);
  const isJpg = /image\/jpe?g/.test(file.type) || /\.jpe?g$/i.test(file.name);
  let doc;
  if (isPdf) {
    try {
      doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    } catch {
      throw new Error('לא הצלחתי לקרוא את קובץ ה-PDF. ייתכן שהוא פגום או מוגן בסיסמה');
    }
  } else if (isPng || isJpg) {
    doc = await PDFDocument.create();
    const img = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);
    const w = img.width * 72 / IMAGE_DPI, h = img.height * 72 / IMAGE_DPI;
    doc.addPage([w, h]).drawImage(img, { x: 0, y: 0, width: w, height: h });
  } else {
    throw new Error('אפשר לטעון קובצי PDF, JPG או PNG');
  }

  const pages = doc.getPages().map((page) => {
    const media = page.getMediaBox();
    const bounds = intersect(page.getCropBox(), media);
    const trimBox = page.node.get(PDFName.of('TrimBox')) ? intersect(page.getTrimBox(), bounds) : null;
    const rotate = ((Math.round(page.getRotation().angle / 90) * 90) % 360 + 360) % 360;
    return { page, bounds, trimBox, rotate };
  });
  if (!pages.length) throw new Error('בקובץ אין עמודים');
  return { name: file.name, doc, pages, isImage: !isPdf };
}

function intersect(a, b) {
  const x = Math.max(a.x, b.x), y = Math.max(a.y, b.y);
  const r = Math.min(a.x + a.width, b.x + b.width), t = Math.min(a.y + a.height, b.y + b.height);
  return r > x && t > y ? { x, y, width: r - x, height: t - y } : b;
}

// גודל העמוד כפי שהוא נראה (אחרי סיבוב העמוד בקובץ), במ"מ
export function pageSizeMM(p) {
  const w = toMM(p.bounds.width), h = toMM(p.bounds.height);
  return p.rotate % 180 ? { w: h, h: w } : { w, h };
}

// ניחוש הגלישה בקובץ: לפי TrimBox אם יש, אחרת לפי התאמה לגודל מוצר מוכר
export function detectBleed(src) {
  const p = src.pages[0];
  if (p.trimBox) {
    const t = p.trimBox, b = p.bounds;
    const inset = Math.min(t.x - b.x, t.y - b.y, b.x + b.width - t.x - t.width, b.y + b.height - t.y - t.height);
    return Math.max(0, round(toMM(inset), 1));
  }
  const { w, h } = pageSizeMM(p);
  const matches = (bl) => PRODUCT_PRESETS.some(pr =>
    (Math.abs(w - 2 * bl - pr.w) < 0.6 && Math.abs(h - 2 * bl - pr.h) < 0.6) ||
    (Math.abs(w - 2 * bl - pr.h) < 0.6 && Math.abs(h - 2 * bl - pr.w) < 0.6));
  if (matches(0)) return 0;
  for (const bl of [3, 2, 5, 4, 1.5, 1]) if (matches(bl)) return bl;
  return 0;
}

// גודל החיתוך של העמוד (העמוד פחות הגלישה)
export function trimSizeMM(p, bleed) {
  const { w, h } = pageSizeMM(p);
  return { w: round(w - 2 * bleed, 1), h: round(h - 2 * bleed, 1) };
}

// פי כמה מגדילים/מקטינים כדי שהקובץ ימלא את גודל המוצר
export function fitScale(trim, product) {
  if (Math.abs(trim.w - product.w) < 0.3 && Math.abs(trim.h - product.h) < 0.3) return 1;
  return Math.max(product.w / trim.w, product.h / trim.h);
}

// ---------- חישוב הסידור על הגיליון ----------
// o: { sheetW, sheetH, itemW, itemH, bleed, gap, margin, marks, rotation: 'auto' | '0' | '90' }
export function computeLayout(o) {
  const markOff = Math.max(o.bleed, MARK_MIN_OFFSET);
  const outer = o.marks ? markOff + MARK_LEN : o.bleed; // מקום שצריך מחוץ לקווי החיתוך
  const aw = o.sheetW - 2 * o.margin - 2 * outer;
  const ah = o.sheetH - 2 * o.margin - 2 * outer;
  const fit = (cw, ch) => {
    const cols = cw > 0 && aw >= cw ? Math.floor((aw + o.gap + 1e-6) / (cw + o.gap)) : 0;
    const rows = ch > 0 && ah >= ch ? Math.floor((ah + o.gap + 1e-6) / (ch + o.gap)) : 0;
    return { cols, rows, cw, ch, count: cols * rows };
  };
  const straight = fit(o.itemW, o.itemH);
  const turned = fit(o.itemH, o.itemW);
  const useTurned = o.rotation === '90' || (o.rotation === 'auto' && turned.count > straight.count);
  const pick = useTurned ? turned : straight;
  const rot = useTurned ? 90 : 0;
  const { cols, rows, cw, ch } = pick;

  const gw = cols * cw + Math.max(0, cols - 1) * o.gap;
  const gh = rows * ch + Math.max(0, rows - 1) * o.gap;
  const x0 = (o.sheetW - gw) / 2, y0 = (o.sheetH - gh) / 2;
  const inner = Math.min(o.bleed, o.gap / 2); // גלישה בין עותקים צמודים
  const cells = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      cells.push({
        x: x0 + c * (cw + o.gap), y: y0 + r * (ch + o.gap), w: cw, h: ch,
        ext: {
          l: c === 0 ? o.bleed : inner, r: c === cols - 1 ? o.bleed : inner,
          b: r === 0 ? o.bleed : inner, t: r === rows - 1 ? o.bleed : inner,
        },
      });
    }
  }
  const uniq = (arr) => [...new Set(arr.map(v => round(v, 3)))].sort((a, b) => a - b);
  const xs = uniq(cells.flatMap(c => [c.x, c.x + c.w]));
  const ys = uniq(cells.flatMap(c => [c.y, c.y + c.h]));
  const used = (pick.count * o.itemW * o.itemH) / (o.sheetW * o.sheetH);

  return {
    ...pick, rot, cells, xs, ys, grid: { x0, y0, gw, gh },
    markOff, markLen: MARK_LEN, outer, used,
    other: useTurned ? straight.count : turned.count,
  };
}

// כשמדפיסים דו-צדדי: איך מסובבים את הגב כדי שיתיישר מול החזית
// flip: 'long' = היפוך על הצלע הארוכה (רגיל), 'short' = היפוך על הצלע הקצרה
export function backRotation(rot, flip, sheetW, sheetH) {
  const verticalAxis = (flip === 'long') === (sheetH >= sheetW);
  return verticalAxis ? (360 - rot) % 360 : (540 - rot) % 360;
}

// חלוקת עמודי הקובץ לעיצובים: חד-צדדי = כל עמוד עיצוב, דו-צדדי = כל זוג עמודים
export function designsOf(src, duplex) {
  const n = src.pages.length;
  const out = [];
  if (duplex) for (let i = 0; i < n; i += 2) out.push({ front: i, back: i + 1 < n ? i + 1 : null });
  else for (let i = 0; i < n; i++) out.push({ front: i, back: null });
  return out;
}

// ---------- יצירת קובץ ה-PDF ----------
// s: { sheetW, sheetH, sheetName, bleed, productW, productH, scale, duplex, flip, marks, copies }
export async function buildPdf(src, s, layout) {
  const out = await PDFDocument.create();
  out.setTitle(`${src.name} - imposed`);
  out.setCreator('Dfus Aharon imposition');
  const font = await out.embedFont(StandardFonts.Helvetica);
  const embeds = new Map();
  const embed = async (i) => {
    if (!embeds.has(i)) {
      const b = src.pages[i].bounds;
      embeds.set(i, await out.embedPage(src.pages[i].page, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height }));
    }
    return embeds.get(i);
  };

  const designs = designsOf(src, s.duplex);
  const backRot = backRotation(layout.rot, s.flip, s.sheetW, s.sheetH);
  const asciiName = src.name.replace(/\.[^.]+$/, '').replace(/[^\x20-\x7e]/g, '').trim();

  const side = async (pageIndex, rot, label) => {
    const sheet = out.addPage([s.sheetW * MM, s.sheetH * MM]);
    if (pageIndex != null) {
      const emb = await embed(pageIndex);
      for (const cell of layout.cells) drawItem(sheet, emb, src.pages[pageIndex], cell, rot, s);
    }
    if (s.marks) drawMarks(sheet, layout);
    drawSlug(sheet, font, layout, s, `${asciiName ? asciiName + '  |  ' : ''}${label}  |  ${s.productW} x ${s.productH} mm  |  ${layout.count} up  |  ${s.sheetName}`);
  };

  for (let d = 0; d < designs.length; d++) {
    const { front, back } = designs[d];
    const tag = designs.length > 1 ? ` ${d + 1}/${designs.length}` : '';
    for (let k = 0; k < Math.max(1, s.copies); k++) {
      await side(front, layout.rot, `FRONT${tag}`);
      if (s.duplex) await side(back, backRot, `BACK${tag}`);
    }
  }
  return out.save();
}

// ציור עותק אחד בתא: ממקם את מרכז החיתוך של הקובץ במרכז התא, מסובב, וחותך בגבול הגלישה
function drawItem(sheet, emb, p, cell, sheetRot, s) {
  const total = ((sheetRot - p.rotate) % 360 + 360) % 360; // סיבוב התוכן (נגד כיוון השעון)
  const b = p.bounds;
  // מרכז אזור החיתוך בקובץ = מרכז העמוד (הגלישה שווה מכל הצדדים)
  const cx = (b.width / 2) * s.scale, cy = (b.height / 2) * s.scale;
  const th = (total * Math.PI) / 180, cos = Math.round(Math.cos(th)), sin = Math.round(Math.sin(th));
  const Cx = (cell.x + cell.w / 2) * MM, Cy = (cell.y + cell.h / 2) * MM;
  const x = Cx - (cx * cos - cy * sin), y = Cy - (cx * sin + cy * cos);

  // אזור החיתוך של התא על הגיליון, כולל הגלישה המותרת לכל צד
  const e = cell.ext;
  const clipX = (cell.x - e.l) * MM, clipY = (cell.y - e.b) * MM;
  const clipW = (cell.w + e.l + e.r) * MM, clipH = (cell.h + e.b + e.t) * MM;
  sheet.pushOperators(pushGraphicsState(), rectangle(clipX, clipY, clipW, clipH), clip(), endPath());
  sheet.drawPage(emb, { x, y, width: b.width * s.scale, height: b.height * s.scale, rotate: degrees(total) });
  sheet.pushOperators(popGraphicsState());
}

const REG = cmyk(1, 1, 1, 1); // צבע רג'יסטרציה: מודפס בכל הפלטות

function drawMarks(sheet, L) {
  const { x0, y0, gw, gh } = L.grid;
  const line = (x1, y1, x2, y2) => sheet.drawLine({
    start: { x: x1 * MM, y: y1 * MM }, end: { x: x2 * MM, y: y2 * MM }, thickness: 0.3, color: REG,
  });
  const top = y0 + gh, right = x0 + gw, o = L.markOff, len = L.markLen;
  for (const x of L.xs) {
    line(x, y0 - o, x, y0 - o - len);
    line(x, top + o, x, top + o + len);
  }
  for (const y of L.ys) {
    line(x0 - o, y, x0 - o - len, y);
    line(right + o, y, right + o + len, y);
  }
}

function drawSlug(sheet, font, L, s, text) {
  const size = 6;
  const yMM = L.grid.y0 - L.outer - 3.5;
  if (yMM < 1.5) return; // אין מקום
  sheet.drawText(text, { x: L.grid.x0 * MM, y: yMM * MM, size, font, color: REG });
}
