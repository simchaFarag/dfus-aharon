// =====================================================================
//  השרת של האתר: רישום הזמנות בגוגל שיטס + תשלום דרך Stripe או Grow (משולם)
//  להעתיק את כל הקובץ הזה ל-Apps Script של הגיליון (הוראות ב-README.txt)
// =====================================================================

// ===== הגדרות - לעדכן כאן =====
const SITE_URL = '';               // כתובת האתר עם / בסוף, למשל 'https://www.dfus-aharon.co.il/'
const PAYMENT_PROVIDER = 'stripe'; // חברת הסליקה: 'stripe' או 'grow'
const OWNER_EMAIL = '';            // לאן לשלוח הודעה על תשלום שהתקבל (ריק = בלי מייל)

// סיסמת המנהל לעמוד הניהול באתר (#/admin): הוספת מוצרים ועדכון מחירים.
// לפחות 10 תווים, לא סיסמה שמשמשת במקום אחר. ריק = עמוד הניהול סגור.
const ADMIN_PASSWORD = '';

// Stripe: המפתח הסודי מ-dashboard.stripe.com ← Developers ← API keys
// sk_test_... = ניסיון (בלי חיוב אמיתי) · sk_live_... = אמיתי. לעולם לא לשים אותו בקבצי האתר!
const STRIPE_SECRET_KEY = '';
// שער הדולר לתשלום בדולר. 0 = השער היציג של בנק ישראל, מתעדכן לבד. אפשר לקבוע שער קבוע, למשל 3.7
const USD_RATE = 0;

// Grow (רק אם PAYMENT_PROVIDER = 'grow')
const GROW_USER_ID = '';       // userId שמקבלים מ-Grow
const GROW_PAGE_CODE = '';     // pageCode שמקבלים מ-Grow
const GROW_SANDBOX = true;     // true = סביבת ניסיון (בלי חיוב אמיתי). אחרי בדיקה מוצלחת: false

// ===== מכאן והלאה אין צורך לשנות =====
const GROW_API = GROW_SANDBOX
  ? 'https://sandbox.meshulam.co.il/api/light/server/1.0/'
  : 'https://secure.meshulam.co.il/api/light/server/1.0/';

const HEADERS = ['תאריך', 'סוג', 'מס׳ הזמנה', 'שם', 'טלפון', 'אימייל', 'מוצרים', 'משלוח', 'סה״כ', 'הערות',
  'סטטוס', 'אסמכתא', 'מזהה תשלום (לא לשנות)', 'מטבע'];
const COL = { order: 3, total: 9, status: 11, asmachta: 12, process: 13, currency: 14 };
const PENDING = 'ממתין לתשלום';

function doPost(e) {
  const type = (e.postData && e.postData.type) || '';
  // בקשה מהאתר (JSON) או עדכון מ-Grow על תשלום (form data)
  if (type.indexOf('text/plain') === 0 || type.indexOf('application/json') === 0) {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'pay') return json(createPayment(d));
    if (d.action === 'adminLogin') return json(adminLogin(d));
    if (d.action === 'saveProduct') return json(saveProduct(d));
    addRow([d.time, d.type, d.order, d.name, d.phone, d.email, d.items, d.delivery, d.total, d.notes, 'חדש', '', '']);
    return json({ ok: true });
  }
  handleGrowCallback(e);
  return ContentService.createTextOutput('ok');
}

// ===== יצירת תשלום =====
function createPayment(d) {
  try {
    const configured = PAYMENT_PROVIDER === 'stripe' ? STRIPE_SECRET_KEY : GROW_USER_ID && GROW_PAGE_CODE;
    if (!configured || !SITE_URL) return { ok: false, error: 'התשלום עדיין לא הוגדר' };
    const name = String(d.name || '').trim(), phone = String(d.phone || '').replace(/[\s-]/g, '');
    if (!/\S+\s+\S+/.test(name)) return { ok: false, error: 'נא לכתוב שם פרטי ושם משפחה' };
    if (!/^05\d{8}$/.test(phone)) return { ok: false, error: 'נא לכתוב מספר נייד תקין' };
    if (!Array.isArray(d.items) || !d.items.length || d.items.length > 50) return { ok: false, error: 'הסל ריק' };

    // המחיר מחושב כאן מחדש מהקטלוג שבאתר. המחיר שהדפדפן שלח לא משמש לחיוב.
    const pricing = loadPricing();
    const lines = []; // { title, details, sum }
    for (const item of d.items) {
      const qty = Math.floor(+item.qty);
      const price = item.ref ? pricing.priceFromConfig(item.ref) : null;
      if (!price || !(qty >= 1 && qty <= 999)) return { ok: false, error: 'אחד המוצרים בסל לא זמין לתשלום מיידי' };
      lines.push({ title: `${item.name}${qty > 1 ? ' × ' + qty : ''}`, details: (item.details || []).join(', '), sum: round(price * qty) });
    }
    const subtotal = round(lines.reduce((t, l) => t + l.sum, 0));
    let ship = pricing.shippingFor(subtotal, d.delivery);
    const order = /^\d{6}-\d{4}$/.test(d.order) ? d.order : Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'yyMMdd-HHmmss');
    const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email || '') ? d.email : '';

    // תשלום בדולר: כל שורה מומרת משקלים לפי השער של היום
    const currency = d.currency === 'usd' ? 'usd' : 'ils';
    let sym = '₪', currencyNote = '₪';
    if (currency === 'usd') {
      if (PAYMENT_PROVIDER !== 'stripe') return { ok: false, error: 'תשלום בדולר זמין רק דרך Stripe' };
      const rate = usdRate();
      if (!rate) return { ok: false, error: 'שער הדולר לא זמין כרגע' };
      const toUsd = (n) => Math.round(n / rate * 100) / 100;
      lines.forEach(l => { l.sum = toUsd(l.sum); });
      ship = toUsd(ship);
      sym = '$';
      currencyNote = `$ (שער ${rate})`;
    }
    const total = round(lines.reduce((t, l) => t + l.sum, 0) + ship);

    const pay = PAYMENT_PROVIDER === 'stripe'
      ? stripeCheckout({ order, lines, ship, email, currency })
      : growCheckout({ order, total, name, phone, email });
    if (!pay) return { ok: false, error: 'חברת הסליקה לא זמינה כרגע' };

    const delivery = d.delivery === 'ship' ? `משלוח (${sym}${ship}): ${d.address}` : 'איסוף עצמי';
    addRow([now(), 'הזמנה', order, name, phone, d.email, lines.map(l => `${l.title} (${sym}${l.sum}): ${l.details}`).join('\n'),
      delivery, total, d.notes, PENDING, '', pay.process, currencyNote]);
    return { ok: true, url: pay.url };
  } catch (err) {
    console.error('createPayment', err);
    return { ok: false, error: 'שגיאה ביצירת התשלום' };
  }
}

// ===== Stripe =====
// פותח דף תשלום מאובטח של Stripe (Checkout). מחזיר { url, process } או null
function stripeCheckout({ order, lines, ship, email, currency }) {
  const params = {
    mode: 'payment',
    success_url: `${SITE_URL}payment.html?result=success&order=${order}`,
    cancel_url: `${SITE_URL}payment.html?result=cancel`,
    client_reference_id: order,
    'metadata[order]': order,
    'payment_intent_data[description]': `הזמנה ${order} - דפוס אהרון`,
    'payment_intent_data[metadata][order]': order,
  };
  if (email) params.customer_email = email;
  const items = ship ? lines.concat({ title: 'משלוח', details: '', sum: ship }) : lines;
  items.forEach((l, i) => {
    const k = `line_items[${i}]`;
    params[`${k}[quantity]`] = 1;
    params[`${k}[price_data][currency]`] = currency;
    params[`${k}[price_data][unit_amount]`] = Math.round(l.sum * 100); // באגורות או בסנטים
    params[`${k}[price_data][product_data][name]`] = l.title.slice(0, 250);
    if (l.details) params[`${k}[price_data][product_data][description]`] = l.details.slice(0, 500);
  });
  const res = stripeCall('post', 'checkout/sessions', params);
  if (!res.url || !res.id) {
    console.error('Stripe checkout', JSON.stringify(res));
    return null;
  }
  return { url: res.url, process: 'stripe|' + res.id };
}

// בודק מול Stripe את כל ההזמנות שממתינות לתשלום ומעדכן את הגיליון.
// רץ אוטומטית כל 5 דקות (הטריגר נוצר ב-testSetup).
// הבדיקה נעשית ישירות מול Stripe עם המפתח הסודי, כך שאי אפשר לזייף "שולם".
function syncStripePayments() {
  if (PAYMENT_PROVIDER !== 'stripe' || !STRIPE_SECRET_KEY) return;
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet(), last = sheet.getLastRow();
    if (last < 2) return;
    const rows = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
    rows.forEach((v, i) => {
      const process = String(v[COL.process - 1]);
      if (v[COL.status - 1] !== PENDING || process.indexOf('stripe|') !== 0) return;
      const row = i + 2;
      const s = stripeCall('get', 'checkout/sessions/' + encodeURIComponent(process.slice(7)));
      if (s.error) return console.error('Stripe session', v[COL.order - 1], JSON.stringify(s.error));
      if (s.payment_status === 'paid') markPayment(sheet, row, { paid: true, sum: s.amount_total / 100, ref: s.payment_intent || s.id });
      else if (s.status === 'expired') sheet.getRange(row, COL.status).setValue('פג תוקף, לא שולם');
    });
  } finally {
    lock.releaseLock();
  }
}

// כמה שקלים שווה דולר אחד. השער היציג של בנק ישראל, נשמר ל-3 שעות. מחזיר 0 אם לא זמין.
function usdRate() {
  if (USD_RATE) return USD_RATE;
  const cache = CacheService.getScriptCache();
  const cached = +cache.get('usdRate');
  if (cached) return cached;
  const sources = [
    ['https://boi.org.il/PublicApi/GetExchangeRate?key=USD', (j) => j.currentExchangeRate / (j.unit || 1)],
    ['https://open.er-api.com/v6/latest/USD', (j) => j.rates && j.rates.ILS], // גיבוי
  ];
  for (const [url, read] of sources) {
    try {
      const rate = Math.round(+read(JSON.parse(UrlFetchApp.fetch(url).getContentText())) * 10000) / 10000;
      if (rate > 2 && rate < 6) { // בדיקת שפיות
        cache.put('usdRate', String(rate), 3 * 3600);
        return rate;
      }
    } catch (err) { console.error('usdRate', url, err); }
  }
  return 0;
}

function stripeCall(method, path, params) {
  const options = { method, headers: { Authorization: 'Bearer ' + STRIPE_SECRET_KEY }, muteHttpExceptions: true };
  if (params) options.payload = Object.keys(params)
    .map(k => encodeURIComponent(k) + '=' + encodeURIComponent(params[k])).join('&');
  const res = UrlFetchApp.fetch('https://api.stripe.com/v1/' + path, options);
  try { return JSON.parse(res.getContentText()); } catch (err) { return { error: { message: res.getContentText() } }; }
}

// ===== Grow =====
function growCheckout({ order, total, name, phone, email }) {
  const res = growCall('createPaymentProcess', {
    pageCode: GROW_PAGE_CODE,
    userId: GROW_USER_ID,
    sum: total.toFixed(2),
    description: `הזמנה ${order} - דפוס אהרון`,
    successUrl: `${SITE_URL}payment.html?result=success&order=${order}`,
    cancelUrl: `${SITE_URL}payment.html?result=cancel`,
    notifyUrl: ScriptApp.getService().getUrl(),
    'pageField[fullName]': name,
    'pageField[phone]': phone,
    'pageField[email]': email,
    cField1: order,
  });
  if (String(res.status) !== '1' || !res.data || !res.data.url) {
    console.error('Grow createPaymentProcess', JSON.stringify(res));
    return null;
  }
  return { url: res.data.url, process: `${res.data.processId}|${res.data.processToken}` };
}

// עדכון מ-Grow אחרי תשלום
function handleGrowCallback(e) {
  const p = readForm(e);
  const get = (key) => p[key] || p[`data[${key}]`] || p[`data[customFields][${key}]`] || '';
  const order = get('cField1');
  const process = `${get('processId')}|${get('processToken')}`;
  if (!order) return console.warn('Grow callback without order', JSON.stringify(p));

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sheet = getSheet();
    const cell = sheet.getRange(1, COL.order, sheet.getLastRow(), 1).createTextFinder(order).matchEntireCell(true).findNext();
    if (!cell) return console.warn('Grow callback: order not found', order);
    const row = cell.getRow();
    // מוודאים שהעדכון באמת מ-Grow: מזהה התשלום הסודי חייב להתאים למה ששמרנו
    if (sheet.getRange(row, COL.process).getValue() !== process) return console.warn('Grow callback: process mismatch', order);
    markPayment(sheet, row, { paid: String(p.status) === '1', sum: +get('sum'), ref: get('asmachta') });
  } finally {
    lock.releaseLock();
  }

  // אישור קבלה ל-Grow. גם אם נכשל, העסקה עצמה כבר בוצעה.
  if (String(p.status) === '1') {
    try { growCall('approveTransaction', Object.assign({}, p, { pageCode: GROW_PAGE_CODE })); }
    catch (err) { console.error('approveTransaction', err); }
  }
}

// Grow מקבלת multipart/form-data בלבד
function growCall(method, fields) {
  const boundary = '----dfus' + Utilities.getUuid();
  const body = Object.keys(fields).map(k =>
    `--${boundary}\r\nContent-Disposition: form-data; name="${k}"\r\n\r\n${fields[k] == null ? '' : fields[k]}\r\n`).join('') + `--${boundary}--\r\n`;
  const res = UrlFetchApp.fetch(GROW_API + method, {
    method: 'post',
    contentType: `multipart/form-data; boundary=${boundary}`,
    payload: Utilities.newBlob('').setDataFromString(body, 'UTF-8').getBytes(),
    muteHttpExceptions: true,
  });
  try { return JSON.parse(res.getContentText()); } catch (err) { return { status: 0, raw: res.getContentText() }; }
}

// ===== ניהול מוצרים ומחירים מהאתר =====
// השינויים נשמרים בגיליון "קטלוג - לא לערוך" (JSON), והאתר קורא אותם ב-GET ?action=catalog
const CATALOG_SHEET = 'קטלוג - לא לערוך';

function doGet(e) {
  if (e.parameter.action === 'catalog') return json(readCatalogPatch());
  return ContentService.createTextOutput('ok');
}

function readCatalogPatch() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('catalogPatch');
  if (cached) return JSON.parse(cached);
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CATALOG_SHEET);
  const text = sheet && sheet.getLastRow() ? sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().map(r => r[0]).join('') : '';
  const patch = text ? JSON.parse(text) : { products: {} };
  cacheCatalogPatch(JSON.stringify(patch));
  return patch;
}

function writeCatalogPatch(patch) {
  const text = JSON.stringify(patch);
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(CATALOG_SHEET) || ss.insertSheet(CATALOG_SHEET, ss.getSheets().length);
  const chunks = text.match(/[\s\S]{1,40000}/g); // תא בגיליון מחזיק עד 50,000 תווים
  sheet.clear();
  sheet.getRange(1, 1, chunks.length, 1).setNumberFormat('@').setValues(chunks.map(c => [c]));
  cacheCatalogPatch(text);
}

function cacheCatalogPatch(text) {
  const cache = CacheService.getScriptCache();
  if (text.length < 90000) cache.put('catalogPatch', text, 21600); else cache.remove('catalogPatch');
}

// בודק את סיסמת המנהל. אחרי 20 ניסיונות שגויים הכניסה נחסמת ל-15 דקות.
function checkAdmin(password) {
  if (!ADMIN_PASSWORD || ADMIN_PASSWORD.length < 10) return 'סיסמת מנהל לא הוגדרה בשרת (ADMIN_PASSWORD, לפחות 10 תווים)';
  const cache = CacheService.getScriptCache();
  const fails = +cache.get('adminFails') || 0;
  if (fails >= 20) return 'יותר מדי ניסיונות שגויים. נסו שוב בעוד 15 דקות';
  if (String(password || '') !== ADMIN_PASSWORD) {
    cache.put('adminFails', String(fails + 1), 900);
    Utilities.sleep(1000);
    return 'סיסמה שגויה';
  }
  return '';
}

function adminLogin(d) {
  const error = checkAdmin(d.password);
  return error ? { ok: false, error } : { ok: true };
}

// d.id: מזהה המוצר · d.data: השדות ששונו (null = מחיקת השינויים / מחיקת מוצר שנוסף באתר)
function saveProduct(d) {
  const error = checkAdmin(d.password);
  if (error) return { ok: false, unauthorized: true, error };
  if (!/^[a-z0-9-]{1,60}$/.test(String(d.id))) return { ok: false, error: 'מזהה מוצר לא תקין' };
  let data = null;
  if (d.data) {
    data = cleanProduct(d.data);
    if (typeof data === 'string') return { ok: false, error: data };
  }
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const patch = readCatalogPatch();
    patch.products = patch.products || {};
    if (data) patch.products[d.id] = data; else delete patch.products[d.id];
    patch.updated = now();
    if (JSON.stringify(patch).length > 400000) return { ok: false, error: 'יותר מדי שינויים שמורים. כדאי להעביר חלק לקובץ הקטלוג' };
    writeCatalogPatch(patch);
    return { ok: true, patch };
  } finally {
    lock.releaseLock();
  }
}

// מקבל רק שדות מוכרים בגודל סביר. מחזיר הודעת שגיאה (מחרוזת) אם משהו לא תקין.
function cleanProduct(d) {
  const str = (v, max) => String(v == null ? '' : v).trim().slice(0, max);
  const num = (v, min, max) => { const n = +v; return isFinite(n) && n >= min && n <= max ? Math.round(n * 10000) / 10000 : null; };
  const list = (v, max) => (Array.isArray(v) ? v : []).slice(0, max);
  const imageOk = (s) => /^(https:\/\/|images\/)[^\s"'<>()\\]+$/.test(s);
  const out = {};

  if ('cat' in d) { out.cat = str(d.cat, 60); out.group = str(d.group, 60) || 'מוצרים נוספים'; }
  ['name', 'short', 'desc', 'badge', 'unitName', 'unitSingle'].forEach(k => {
    if (k in d) out[k] = str(d[k], { name: 120, short: 200, desc: 3000, badge: 30 }[k] || 20);
  });
  if ('name' in out && !out.name) return 'חסר שם מוצר';
  if ('features' in d) out.features = list(d.features, 20).map(f => str(f, 200)).filter(Boolean);
  if ('images' in d) out.images = list(d.images, 10).map(s => str(s, 500)).filter(imageOk);
  if ('hidden' in d) out.hidden = d.hidden === true;

  if ('quantities' in d) {
    out.quantities = [];
    for (const q of list(d.quantities, 30)) {
      const r = { qty: num(q.qty, 1, 1000000), price: num(q.price, 0, 1000000) };
      if (r.qty === null || r.price === null || r.qty !== Math.floor(r.qty)) return 'יש כמות או מחיר לא תקינים';
      if (q.old != null && q.old !== '') { r.old = num(q.old, 0, 1000000); if (r.old === null) return 'מחיר לפני מבצע לא תקין'; }
      out.quantities.push(r);
    }
    if (!out.quantities.length) return 'צריך לפחות כמות אחת';
  }

  if ('options' in d) {
    out.options = [];
    for (const g of list(d.options, 15)) {
      const choices = [];
      for (const c of list(g && g.choices, 40)) {
        const r = { label: str(c.label, 80) };
        if (!r.label) return 'לכל בחירה צריך שם';
        for (const k of ['add', 'perUnit', 'x', 'perM2']) {
          if (c[k] == null || c[k] === '') continue;
          r[k] = num(c[k], k === 'x' ? 0 : -1000000, 1000000);
          if (r[k] === null) return 'יש תוספת מחיר לא תקינה';
        }
        if (c.custom === true) r.custom = true;
        if (c.desc) r.desc = str(c.desc, 300);
        if (c.image && imageOk(str(c.image, 500))) r.image = str(c.image, 500);
        choices.push(r);
      }
      const name = str(g && g.name, 60);
      if (!name || !choices.length) return 'לכל אפשרות צריך שם ולפחות בחירה אחת';
      out.options.push({ name, choices });
    }
  }
  return out;
}

// ===== עזרים =====
// מעדכן שורה בגיליון אחרי תשלום (משותף ל-Stripe ול-Grow) ושולח מייל לבעל העסק
function markPayment(sheet, row, { paid, sum, ref }) {
  const v = sheet.getRange(row, 1, 1, HEADERS.length).getValues()[0];
  const expected = +v[COL.total - 1]; // במטבע שבו חויב הלקוח
  const sym = String(v[COL.currency - 1]).charAt(0) === '$' ? '$' : '₪';
  const status = !paid ? 'התשלום נכשל' : Math.abs(sum - expected) > 0.01 ? `שולם ${sym}${sum} - לא תואם לסכום!` : 'שולם ✓';
  sheet.getRange(row, COL.status).setValue(status);
  sheet.getRange(row, COL.asmachta).setValue(ref || '');
  if (!paid) return;
  sheet.getRange(row, 1, 1, HEADERS.length).setBackground('#e6f4ea');
  if (OWNER_EMAIL) {
    v[COL.status - 1] = status;
    v[COL.asmachta - 1] = ref || '';
    MailApp.sendEmail(OWNER_EMAIL, `💳 התקבל תשלום: הזמנה ${v[COL.order - 1]} · ${sym}${sum}`,
      HEADERS.map((h, i) => i === COL.process - 1 ? null : `${h}: ${v[i]}`).filter(Boolean).join('\n'));
  }
}

// טוען את js/catalog.js ו-js/pricing.js מהאתר, כך שהמחירים תמיד זהים לאתר
function loadPricing() {
  const cache = CacheService.getScriptCache();
  const load = (path) => {
    let code = cache.get(path);
    if (!code) {
      code = UrlFetchApp.fetch(SITE_URL + path).getContentText('UTF-8');
      cache.put(path, code, 600); // 10 דקות
    }
    return code;
  };
  // כולל המוצרים והמחירים שעודכנו בעמוד הניהול
  return new Function('patch', load('js/catalog.js') + '\n' + load('js/pricing.js') +
    '\nif (typeof applyCatalogPatch === "function") applyCatalogPatch(patch);\nreturn { priceFromConfig, shippingFor };')(readCatalogPatch());
}

// קורא את השדות שנשלחו, גם כ-form רגיל וגם כ-multipart
function readForm(e) {
  if (e.parameter && Object.keys(e.parameter).length) return e.parameter;
  const out = {};
  const text = (e.postData && e.postData.contents) || '';
  const re = /name="([^"]+)"\r?\n\r?\n([\s\S]*?)\r?\n--/g;
  let m;
  while ((m = re.exec(text))) out[m[1]] = m[2];
  return out;
}

function getSheet() {
  const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.setRightToLeft(true);
  } else if (sheet.getRange(1, COL.currency).getValue() === '') {
    // גיליון שנוצר לפני שנוספה עמודת המטבע
    sheet.getRange(1, COL.currency).setValue(HEADERS[COL.currency - 1]).setFontWeight('bold');
  }
  return sheet;
}

function addRow(values) {
  // ניקוי: מונע מטקסט שמתחיל ב-= להפוך לנוסחה בגיליון
  const clean = (v) => {
    if (typeof v === 'number') return v;
    const s = String(v == null ? '' : v).slice(0, 5000);
    return /^[=+\-@]/.test(s) ? "'" + s : s;
  };
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { getSheet().appendRow(values.map(clean)); } finally { lock.releaseLock(); }
}

const round = (n) => Math.round(n * 100) / 100;
const now = () => Utilities.formatDate(new Date(), 'Asia/Jerusalem', 'dd/MM/yyyy HH:mm');
const json = (o) => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

// ===== בדיקה: להריץ מתוך העורך (בחירת testSetup ← הפעלה) =====
function testSetup() {
  const pricing = loadPricing();
  console.log('הקטלוג נטען מהאתר ✓');
  console.log('משלוח להזמנה של ₪100:', pricing.shippingFor(100, 'ship'));
  console.log(ADMIN_PASSWORD.length >= 10 ? 'סיסמת מנהל הוגדרה ✓' : 'אין סיסמת מנהל: עמוד הניהול באתר סגור (ADMIN_PASSWORD, לפחות 10 תווים)');

  if (PAYMENT_PROVIDER !== 'stripe') {
    console.log('כתובת השרת (notifyUrl):', ScriptApp.getService().getUrl());
    console.log(GROW_USER_ID && GROW_PAGE_CODE ? 'פרטי Grow הוזנו ✓' : 'חסרים userId / pageCode של Grow');
    return;
  }
  if (!STRIPE_SECRET_KEY) return console.log('חסר STRIPE_SECRET_KEY');
  const b = stripeCall('get', 'balance');
  if (b.error) return console.log('המפתח של Stripe לא תקין: ' + b.error.message);
  console.log(`Stripe מחובר ✓ (${b.livemode ? 'מצב אמיתי - חיוב אמיתי!' : 'מצב ניסיון'})`);
  const rate = usdRate();
  console.log(rate ? `שער הדולר: ₪${rate} ✓` : 'לא הצלחנו לקבל את שער הדולר (תשלום בדולר לא יעבוד)');
  // בדיקה אוטומטית של תשלומים כל 5 דקות
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'syncStripePayments')) {
    ScriptApp.newTrigger('syncStripePayments').timeBased().everyMinutes(5).create();
  }
  console.log('בדיקת תשלומים אוטומטית כל 5 דקות ✓');
}
