// =====================================================================
//  חישוב מחירים ומשלוח
//  הקובץ הזה משמש גם את האתר וגם את השרת (גוגל שיטס) שבודק את הסכום לפני התשלום,
//  כך שהלקוח לא יכול לשנות מחיר בדפדפן.
// =====================================================================

const SHIPPING_PRICE = 35;      // מחיר משלוח בש"ח
const FREE_SHIPPING_FROM = 500; // משלוח חינם מעל סכום זה (0 = אף פעם)

// picks: האפשרות שנבחרה בכל קבוצה · q: הכמות · m2: שטח במידה מיוחדת
function calcPrice(picks, q, m2 = 0) {
  let total = q.price, mult = 1;
  picks.forEach(c => {
    total += (c.add || 0) + (c.perUnit || 0) * q.qty + (c.perM2 || 0) * m2 * q.qty;
    if (c.x) mult *= c.x;
  });
  return Math.round(total * mult * 100) / 100;
}

// מחיר של פריט בסל לפי הבחירות שנשמרו בו: { id, o: [מספר האפשרות בכל קבוצה], q: מספר הכמות, w, h }
// מחזיר null אם הפריט לא תקין (מוצר שנמחק, אפשרות שלא קיימת)
function priceFromConfig(cfg) {
  const p = categories.flatMap(c => c.groups.flatMap(g => g.products)).find(x => x.id === cfg.id);
  if (!p) return null;
  const groups = [...p.options, ...COMMON_OPTIONS];
  if (!Array.isArray(cfg.o) || cfg.o.length !== groups.length) return null;
  const picks = groups.map((g, gi) => g.choices[cfg.o[gi]]);
  const q = p.quantities[cfg.q];
  if (!q || picks.some(c => !c)) return null;
  const custom = picks.some(c => c.custom);
  const w = custom ? Math.min(1000, Math.max(0, +cfg.w || 0)) : 0;
  const h = custom ? Math.min(1000, Math.max(0, +cfg.h || 0)) : 0;
  return calcPrice(picks, q, (w * h) / 10000);
}

function shippingFor(subtotal, delivery) {
  if (delivery !== 'ship') return 0;
  return FREE_SHIPPING_FROM && subtotal >= FREE_SHIPPING_FROM ? 0 : SHIPPING_PRICE;
}

// =====================================================================
//  שינויים מעמוד הניהול באתר (#/admin)
//  מוצרים ומחירים שהמנהל הוסיף או עדכן נשמרים בגוגל שיטס, ומוחלים כאן על הקטלוג.
//  גם השרת מחיל אותם, כך שהמחיר בתשלום תמיד זהה למחיר באתר.
// =====================================================================

// הקטלוג המקורי מהקובץ, לפני שינויים
const BASE_CATEGORIES = JSON.stringify(categories);
const PRODUCT_FIELDS = ['name', 'short', 'desc', 'badge', 'features', 'images', 'quantities', 'options', 'unitName', 'unitSingle', 'hidden'];

// patch: { products: { [מזהה מוצר]: { שדות שהשתנו, cat, group } } }
// keepHidden: גם מוצרים מוסתרים (לעמוד הניהול)
function catalogWithPatch(patch, keepHidden) {
  const cats = JSON.parse(BASE_CATEGORIES);
  const changes = (patch && patch.products) || {};
  Object.keys(changes).forEach(id => {
    const d = changes[id];
    let p = null, home = null;
    cats.forEach(c => c.groups.forEach(g => g.products.forEach(x => { if (x.id === id) { p = x; home = g; } })));
    // מוצר חדש, או מוצר שהועבר לקטגוריה או לקבוצה אחרת
    if (!p || (d.cat && (d.cat !== cats.find(c => c.groups.includes(home)).id || d.group !== home.name))) {
      const c = cats.find(x => x.id === d.cat);
      if (!c) return;
      const groupName = d.group || 'מוצרים נוספים';
      let g = c.groups.find(x => x.name === groupName);
      if (!g) c.groups.push(g = { name: groupName, products: [] });
      if (p) home.products.splice(home.products.indexOf(p), 1);
      else p = { id, images: [], options: [], quantities: [] };
      g.products.push(p);
    }
    PRODUCT_FIELDS.forEach(k => { if (k in d) p[k] = d[k]; });
  });
  cats.forEach(c => {
    if (!keepHidden) c.groups.forEach(g => { g.products = g.products.filter(p => !p.hidden); });
    c.groups = c.groups.filter(g => g.products.length);
  });
  return cats;
}

// מחיל את השינויים על הקטלוג שהאתר והשרת משתמשים בו
function applyCatalogPatch(patch) {
  categories.splice(0, categories.length, ...catalogWithPatch(patch, false));
}
