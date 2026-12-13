// ===== סגירת קובץ לדפוס: גודל סופי + שולי חיתוך =====
// מקבל תמונה (JPG/PNG/WEBP) או PDF, מתאים אותו לגודל המוצר ומוסיף שולי חיתוך.
// אם בקובץ אין שולי חיתוך, ממלאים אותם בשיקוף של הקצוות (כמו "Add bleed" באקרובט),
// או מגדילים מעט את העיצוב. הכול רץ בדפדפן, והקבצים לא נשלחים לשום שרת.
import {
  PDFDocument, concatTransformationMatrix, drawObject,
  pushGraphicsState, popGraphicsState, rectangle, clip, endPath,
} from 'pdf-lib';
import { MM, round, loadSource, detectBleed, pageSizeMM } from './engine.js';

export const BLEED_MM = 3; // שולי החיתוך שהדפוס מבקש
export const SAFE_MM = 3;  // מרחק מומלץ של טקסט מקו החיתוך
const IMAGE_DPI = 300;     // תמונה נטענת לפי 300 DPI (רק נקודת התחלה, הגודל נקבע לפי המוצר)
const PX = 72 / IMAGE_DPI; // נקודות PDF לכל פיקסל

// גדלים נפוצים, בס"מ (רוחב × גובה במצב עומד)
export const SIZE_PRESETS = [
  { name: 'כרטיס ביקור', w: 9, h: 5 },
  { name: 'כרטיס 8.5×5.5', w: 8.5, h: 5.5 },
  { name: 'A6', w: 10.5, h: 14.8 },
  { name: 'A5', w: 14.8, h: 21 },
  { name: 'A4', w: 21, h: 29.7 },
  { name: 'A3', w: 29.7, h: 42 },
  { name: 'DL', w: 9.9, h: 21 },
  { name: '10×15', w: 10, h: 15 },
  { name: '13×18', w: 13, h: 18 },
  { name: '20×30', w: 20, h: 30 },
  { name: '30×40', w: 30, h: 40 },
  { name: '50×70', w: 50, h: 70 },
];

// ---------- מטריצות (כמו ב-PDF: x' = a·x + c·y + e, y' = b·x + d·y + f) ----------
const I = [1, 0, 0, 1, 0, 0];
// mul(A, B) = קודם B ואחר כך A
export function mul(A, B) {
  return [
    A[0] * B[0] + A[2] * B[1], A[1] * B[0] + A[3] * B[1],
    A[0] * B[2] + A[2] * B[3], A[1] * B[2] + A[3] * B[3],
    A[0] * B[4] + A[2] * B[5] + A[4], A[1] * B[4] + A[3] * B[5] + A[5],
  ];
}
const flipY = (h) => [1, 0, 0, -1, 0, h];

// סיבוב עמוד PDF (/Rotate, בכיוון השעון) → מהתוכן המקורי לעמוד כפי שהוא נראה
function rotateMatrix(rot, bw, bh) {
  if (rot === 90) return [0, -1, 1, 0, 0, bw];
  if (rot === 180) return [-1, 0, 0, -1, bw, bh];
  if (rot === 270) return [0, 1, -1, 0, bh, 0];
  return I;
}

// כיוון התמונה מהמצלמה (EXIF Orientation) → מהפיקסלים הגולמיים לתמונה כפי שהיא נראית
// fw, fh = גודל התמונה הגולמית. החישוב בצירים של תמונה (Y למטה) ואז מומר לצירי PDF (Y למעלה)
function orientMatrix(o, fw, fh) {
  const down = {
    2: [-1, 0, 0, 1, fw, 0], 3: [-1, 0, 0, -1, fw, fh], 4: [1, 0, 0, -1, 0, fh],
    5: [0, 1, 1, 0, 0, 0], 6: [0, 1, -1, 0, fh, 0], 7: [0, -1, -1, 0, fh, fw], 8: [0, -1, 1, 0, 0, fw],
  }[o];
  if (!down) return I;
  const H = o >= 5 ? fw : fh;
  return mul(flipY(H), mul(down, flipY(fh)));
}

// קריאת כיוון הצילום מתוך קובץ JPG (תמונות מטלפון שמורות לפעמים "על הצד")
function jpegOrientation(b) {
  try {
    if (b[0] !== 0xff || b[1] !== 0xd8) return 1;
    let i = 2;
    while (i + 10 < b.length && b[i] === 0xff) {
      const marker = b[i + 1], len = (b[i + 2] << 8) | b[i + 3];
      if (marker === 0xda) return 1; // תחילת נתוני התמונה, אין EXIF
      if (marker === 0xe1 && b[i + 4] === 0x45 && b[i + 5] === 0x78 && b[i + 6] === 0x69 && b[i + 7] === 0x66) {
        const t = i + 10, le = b[t] === 0x49;
        const u16 = (o) => le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1];
        const u32 = (o) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3])) >>> 0;
        const ifd = t + u32(t + 4), n = u16(ifd);
        for (let k = 0; k < n; k++) {
          const e = ifd + 2 + k * 12;
          if (u16(e) === 0x0112) { const v = u16(e + 8); return v >= 1 && v <= 8 ? v : 1; }
        }
        return 1;
      }
      i += 2 + len;
    }
  } catch { /* קובץ לא תקין: מתייחסים כאילו אין סיבוב */ }
  return 1;
}

const pngSize = (b) => {
  const v = new DataView(b.buffer, b.byteOffset);
  return { w: v.getUint32(16), h: v.getUint32(20) };
};

async function decodeImage(blob) {
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    return img;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// תמונה מוקטנת לתצוגה מקדימה, כבר בכיוון הנכון (הדפדפן מסובב לפי EXIF)
async function makePreview(blob) {
  try {
    const img = await decodeImage(blob);
    const k = Math.min(1, 1600 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', 0.85);
  } catch {
    return null;
  }
}

// פורמטים אחרים (WEBP, GIF, BMP) מומרים ל-PNG דרך הדפדפן
async function toPng(file) {
  let img;
  try { img = await decodeImage(file); } catch { throw new Error('הדפדפן לא הצליח לפתוח את התמונה. שמרו אותה כ-JPG או PNG ונסו שוב'); }
  const c = document.createElement('canvas');
  c.width = img.naturalWidth; c.height = img.naturalHeight;
  c.getContext('2d').drawImage(img, 0, 0);
  const blob = await new Promise(r => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('התמונה גדולה מדי לדפדפן הזה. נסו מהמחשב או הקטינו את התמונה');
  return new Uint8Array(await blob.arrayBuffer());
}

// ---------- טעינת קובץ ----------
// מחזיר { name, kind: 'pdf' | 'image', items: [עמוד לכל עמוד בקובץ], px, preview }
// כל item: w, h = גודל העמוד כפי שהוא נראה (בנקודות), bleed = שולי חיתוך שכבר יש בקובץ (בנקודות),
// form = מטריצה מהאובייקט המוטמע לעמוד כפי שהוא נראה, embed(out) = הטמעה במסמך החדש
export async function loadFile(file) {
  const name = file.name || 'file';
  if (file.size > 300 * 1024 * 1024) throw new Error('הקובץ גדול מדי (מעל 300MB)');
  const type = file.type || '';
  const isPdf = type === 'application/pdf' || /\.pdf$/i.test(name);
  if (/\.(heic|heif)$/i.test(name) || /heic|heif/.test(type)) {
    throw new Error('קובצי HEIC (מאייפון) לא נתמכים כאן. שלחו את התמונה לעצמכם כ-JPG, או העלו אותה מהטלפון ישירות לאתר');
  }

  if (isPdf) {
    const src = await loadSource(file);
    const items = src.pages.map((p) => {
      const b = p.bounds, size = pageSizeMM(p);
      return {
        w: size.w * MM, h: size.h * MM,
        bleed: detectBleed({ pages: [p] }) * MM,
        form: rotateMatrix(p.rotate, b.width, b.height),
        embed: async (out) => ({
          kind: 'page',
          ref: (await out.embedPage(p.page, { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height })).ref,
        }),
      };
    });
    return { name, kind: 'pdf', items };
  }

  let bytes = new Uint8Array(await file.arrayBuffer());
  const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  if (!isJpg && !isPng && !type.startsWith('image/')) throw new Error('אפשר להעלות PDF או תמונה (JPG, PNG, WEBP)');
  let kind = isJpg ? 'jpg' : 'png';
  if (!isJpg && !isPng) bytes = await toPng(file);

  let raw, orient = 1;
  if (kind === 'jpg') {
    orient = jpegOrientation(bytes);
    try {
      const tmp = await PDFDocument.create();
      const im = await tmp.embedJpg(bytes);
      raw = { w: im.width, h: im.height };
    } catch {
      // JPG שהספרייה לא מכירה: ממירים ל-PNG דרך הדפדפן
      bytes = await toPng(file); kind = 'png'; orient = 1;
    }
  }
  if (kind === 'png') raw = pngSize(bytes);
  if (!raw?.w || !raw?.h) throw new Error('לא הצלחתי לקרוא את גודל התמונה');

  const px = orient >= 5 ? { w: raw.h, h: raw.w } : raw;
  const fw = raw.w * PX, fh = raw.h * PX;
  const item = {
    w: px.w * PX, h: px.h * PX, bleed: 0,
    // תמונה ב-PDF מצוירת על ריבוע 1×1, לכן קודם מגדילים לגודל שלה
    form: mul(orientMatrix(orient, fw, fh), [fw, 0, 0, fh, 0, 0]),
    embed: async (out) => ({
      kind: 'image',
      ref: (kind === 'jpg' ? await out.embedJpg(bytes) : await out.embedPng(bytes)).ref,
    }),
  };
  return { name, kind: 'image', items: [item], px, preview: await makePreview(file) };
}

// ---------- חישוב המיקום ----------
// opt: { w, h } = גודל המוצר במ"מ, fit: 'cover' (ממלא, חותך עודפים) | 'contain' (הכול נכנס, שוליים לבנים),
// edge: 'mirror' (שולי חיתוך בשיקוף) | 'enlarge' (הגדלה קלה של העיצוב)
export function geometry(item, opt) {
  const B = BLEED_MM * MM, pw = opt.w * MM, ph = opt.h * MM;
  const PW = pw + 2 * B, PH = ph + 2 * B;
  const W = item.w, H = item.h, sb = item.bleed;
  const Tw = W - 2 * sb, Th = H - 2 * sb; // גודל החיתוך של הקובץ המקורי
  const cover = opt.fit !== 'contain';
  let s = cover ? Math.max(pw / Tw, ph / Th) : Math.min(pw / Tw, ph / Th);
  // הבדל זניח בגודל (פחות מ-0.3 מ"מ): משאירים 100%
  if (Math.abs(Tw - pw) < 0.3 * MM && Math.abs(Th - ph) < 0.3 * MM) s = 1;
  if (cover && opt.edge === 'enlarge') s = Math.max(s, PW / W, PH / H);
  const ox = B + pw / 2 - (s * W) / 2, oy = B + ph / 2 - (s * H) / 2;

  // אזור החיתוך של העיצוב על העמוד החדש
  const ct = { x0: ox + s * sb, y0: oy + s * sb, x1: ox + s * (W - sb), y1: oy + s * (H - sb) };
  const tol = 0.2 * MM;
  // מה מצויר: צד שהעיצוב מגיע בו עד קו החיתוך ממשיך עד סוף שולי החיתוך. צד אחר נשאר לבן
  const clipBox = {
    x0: ct.x0 <= B + tol ? 0 : ct.x0,
    y0: ct.y0 <= B + tol ? 0 : ct.y0,
    x1: ct.x1 >= B + pw - tol ? PW : ct.x1,
    y1: ct.y1 >= B + ph - tol ? PH : ct.y1,
  };
  clipBox.x0 = Math.max(0, clipBox.x0); clipBox.y0 = Math.max(0, clipBox.y0);
  clipBox.x1 = Math.min(PW, clipBox.x1); clipBox.y1 = Math.min(PH, clipBox.y1);

  // העתקים בשיקוף סביב העיצוב. מציירים רק את מה שנראה בתוך האזור.
  // השיקוף נעשה מעט פנימה מהקצה (d), כך שההעתק נכנס קצת מתחת לעיצוב,
  // והעיצוב עצמו מצויר אחרון. בלי זה מופיע בתוכנות צפייה קו דק בהיר בתפר
  const d = 0.3 / s; // 0.3 נקודות בעמוד הסופי (כ-0.1 מ"מ)
  const copies = [];
  let mirrored = false;
  for (const i of [-1, 0, 1]) {
    for (const j of [-1, 0, 1]) {
      if (!i && !j) continue;
      const x0 = ox + s * i * W, x1 = x0 + s * W, y0 = oy + s * j * H, y1 = y0 + s * H;
      const visible = Math.min(x1, clipBox.x1) - Math.max(x0, clipBox.x0) > 0.01 && Math.min(y1, clipBox.y1) - Math.max(y0, clipBox.y0) > 0.01;
      if (!visible) continue;
      mirrored = true;
      copies.push([
        i ? -1 : 1, 0, 0, j ? -1 : 1,
        i === -1 ? 2 * d : i === 1 ? 2 * (W - d) : 0,
        j === -1 ? 2 * d : j === 1 ? 2 * (H - d) : 0,
      ]);
    }
  }
  copies.push(I); // העיצוב עצמו, אחרון ומעל השיקופים

  const visibleArea = Math.max(0, Math.min(ct.x1, B + pw) - Math.max(ct.x0, B)) * Math.max(0, Math.min(ct.y1, B + ph) - Math.max(ct.y0, B));
  const designArea = (ct.x1 - ct.x0) * (ct.y1 - ct.y0);
  return {
    s, ox, oy, B, pw, ph, PW, PH, clipBox, copies, mirrored,
    out: [s, 0, 0, s, ox, oy],
    cropped: designArea > 0 ? Math.max(0, 1 - visibleArea / designArea) : 0, // כמה מהעיצוב ייחתך
    whiteSides: !cover && (ct.x0 > B + tol || ct.y0 > B + tol), // שוליים לבנים בתוך המוצר
    fileBleedMM: round((s * sb) / MM, 1), // שולי חיתוך שהגיעו מהקובץ עצמו
  };
}

// ---------- יצירת ה-PDF הסגור ----------
export async function buildClosed(src, opt) {
  const out = await PDFDocument.create();
  const base = src.name.replace(/\.[^.]+$/, '');
  out.setTitle(base);
  out.setCreator('Dfus Aharon - file prep');
  for (const item of src.items) {
    const g = geometry(item, opt);
    const page = out.addPage([g.PW, g.PH]);
    page.setBleedBox(0, 0, g.PW, g.PH);
    page.setTrimBox(g.B, g.B, g.pw, g.ph);
    const { kind, ref } = await item.embed(out);
    const xo = page.node.newXObject(kind === 'image' ? 'Image' : 'EmbeddedPdfPage', ref);
    const c = g.clipBox;
    page.pushOperators(pushGraphicsState(), rectangle(c.x0, c.y0, c.x1 - c.x0, c.y1 - c.y0), clip(), endPath());
    for (const M of g.copies) {
      const m = mul(g.out, mul(M, item.form));
      page.pushOperators(pushGraphicsState(), concatTransformationMatrix(...m), drawObject(xo), popGraphicsState());
    }
    page.pushOperators(popGraphicsState());
  }
  return out.save();
}

// רזולוציה בפועל של תמונה בגודל שנבחר, והאם היא מספיקה
export function imageDpi(g) {
  return Math.round(IMAGE_DPI / g.s);
}
export function dpiLevel(dpi, opt) {
  const large = Math.max(opt.w, opt.h) > 500; // שלטים ופוסטרים נראים מרחוק, מספיקה רזולוציה נמוכה יותר
  const [good, ok] = large ? [120, 75] : [250, 150];
  return dpi >= good ? 'good' : dpi >= ok ? 'ok' : 'low';
}
