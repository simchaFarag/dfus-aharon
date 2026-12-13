// הקטלוג והמחירים נמצאים ב-public/js/catalog.js וב-public/js/pricing.js.
// הם נטענים לפני React כסקריפטים רגילים, כי גם השרת בגוגל שיטס קורא אותם מהאתר.
// כאן רק מחברים אותם ל-React, ומוסיפים את השינויים שהמנהל שמר באתר (עמוד #/admin).
/* global categories, COMMON_OPTIONS, BESTSELLERS, calcPrice, shippingFor, SHIPPING_PRICE, FREE_SHIPPING_FROM, applyCatalogPatch, catalogWithPatch */
import { useSyncExternalStore } from 'react';
import { ORDERS_SHEET_URL } from './config.js';

// אותו מערך כמו בקובץ הקטלוג. שינויים מהניהול מוחלפים בתוכו, כך שגם חישוב המחיר רואה אותם.
export const CATEGORIES = categories;
export const BESTSELLER_IDS = BESTSELLERS;
export const SHIPPING = { price: SHIPPING_PRICE, freeFrom: FREE_SHIPPING_FROM };
const priceOf = calcPrice, shippingOf = shippingFor;
export { priceOf as calcPrice, shippingOf as shippingFor };

// כל מוצר יודע לאיזו קטגוריה וקבוצה הוא שייך
function link(cats) {
  return cats.flatMap(c => c.groups.flatMap(g => g.products.map(p => {
    p.cat = c; p.group = g.name;
    p.unitName = p.unitName || 'יח׳';
    p.unitSingle = p.unitSingle || 'יחידה';
    return p;
  })));
}

// כל המוצרים ברשימה אחת
export let allProducts = link(CATEGORIES);

export const findCat = (id) => CATEGORIES.find(c => c.id === id);
export const findProduct = (id) => allProducts.find(p => p.id === id);
export const productOptions = (p) => [...p.options, ...COMMON_OPTIONS];

// המחיר הנמוך ביותר של מוצר (עם אפשרויות ברירת המחדל), להצגת "החל מ-"
export function fromPrice(p) {
  const picks = productOptions(p).map(g => g.choices[0]);
  let best = null;
  p.quantities.forEach(q => {
    const price = calcPrice(picks, q);
    if (price && (!best || price < best.price)) best = { price, old: q.old ? calcPrice(picks, { ...q, price: q.old }) : 0 };
  });
  return best;
}

// ===== שינויים מעמוד הניהול =====
const PATCH_KEY = 'catalogPatch';
let patch = { products: {} };
let version = 0;
const listeners = new Set();

export const getCatalogPatch = () => patch;

// הקטלוג המלא לעמוד הניהול: כולל מוצרים מוסתרים. בלי patch = הקטלוג המקורי מהקובץ.
export const adminCatalog = (p = patch) => link(catalogWithPatch(p, true));

export function setCatalogPatch(next) {
  if (!next || typeof next.products !== 'object') return;
  patch = next;
  applyCatalogPatch(next);
  allProducts = link(CATEGORIES);
  version++;
  listeners.forEach(l => l());
}

// מספר שעולה בכל שינוי בקטלוג, כדי שהעמודים יתעדכנו
export function useCatalogVersion() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => version);
}

// טוען את השינויים: קודם מהשמירה בדפדפן (מיידי), ואז מהשרת.
// מחכה לשרת עד waitMs לפני שהאתר מוצג, ואם הוא מאחר - האתר מתעדכן כשהתשובה מגיעה.
export function loadCatalogPatch(waitMs = 1500) {
  let cached = null;
  try { cached = localStorage.getItem(PATCH_KEY); } catch {}
  if (cached) try { setCatalogPatch(JSON.parse(cached)); } catch {}
  if (!ORDERS_SHEET_URL) return Promise.resolve();

  const fresh = fetch(ORDERS_SHEET_URL + '?action=catalog')
    .then(r => r.json())
    .then(data => {
      const text = JSON.stringify(data);
      if (text === cached || !data || typeof data.products !== 'object') return;
      try { localStorage.setItem(PATCH_KEY, text); } catch {}
      setCatalogPatch(data);
    })
    .catch(err => console.warn('catalog patch', err));
  return cached ? Promise.resolve() : Promise.race([fresh, new Promise(r => setTimeout(r, waitMs))]);
}

// אחרי שמירה בעמוד הניהול
export function saveCatalogPatchLocally(next) {
  try { localStorage.setItem(PATCH_KEY, JSON.stringify(next)); } catch {}
  setCatalogPatch(next);
}
