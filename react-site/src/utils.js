import { WHATSAPP, ORDERS_SHEET_URL } from './config.js';

export const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
export const waHome = `https://wa.me/${WHATSAPP}`;
export const money = (n) => '₪' + n.toLocaleString('he-IL', { maximumFractionDigits: 2 });
// צבע הקטגוריה כמשתנה CSS: הרקע מקבל גוון עדין והאייקון את הצבע עצמו (ב-styles.css: .tinted)
export const tint = (color) => ({ '--tint': color || '#111318' });
export const scrollToId = (id, behavior = 'smooth') => document.getElementById(id)?.scrollIntoView({ behavior });

// מספר הזמנה ייחודי: תאריך + 4 ספרות אקראיות, למשל 261011-4827
export function newOrderNo() {
  const d = new Date();
  const ymd = String(d.getFullYear()).slice(-2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  return `${ymd}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
}

// שליחת שורה לגוגל שיטס (אם הוגדר). לא עוצר את ההזמנה אם נכשל.
export function logToSheet(data) {
  if (!ORDERS_SHEET_URL) return;
  try {
    fetch(ORDERS_SHEET_URL, {
      method: 'POST', mode: 'no-cors', keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, time: new Date().toLocaleString('he-IL') }),
    }).catch(() => {});
  } catch {}
}
