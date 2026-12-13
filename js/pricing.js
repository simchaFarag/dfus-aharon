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
