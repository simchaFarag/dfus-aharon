import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { ONLINE_PAYMENT, ORDERS_SHEET_URL } from './config.js';
import { shippingFor } from './catalog.js';
import { money } from './utils.js';

// ===== סל קניות, הודעות קופצות וחלונות =====
// כל פריט בסל: { key, name, details[], price (0 = יתומחר בהמשך), qty, icon, color, image, ref (הבחירות במספרים) }
const CART_KEY = 'cart2';

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch { return []; }
}

export const itemPrice = (i) => i.price ? money(i.price * i.qty) : 'יתומחר';
export const itemLine = (i) => `${i.name}${i.qty > 1 ? ` × ${i.qty}` : ''}`;

const StoreContext = createContext(null);
export const useStore = () => useContext(StoreContext);

export function StoreProvider({ children }) {
  const [cart, setCart] = useState(loadCart);
  const [panel, setPanel] = useState(null); // 'cart' | 'checkout' | null
  const [toast, setToast] = useState({ text: '', show: false });
  const toastTimer = useRef();
  const lastFocus = useRef(null);

  useEffect(() => {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch {}
  }, [cart]);

  const showToast = useCallback((text) => {
    setToast({ text, show: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(t => ({ ...t, show: false })), 2200);
  }, []);

  const addItem = useCallback((item) => {
    setCart(c => c.some(i => i.key === item.key)
      ? c.map(i => i.key === item.key ? { ...i, qty: i.qty + 1 } : i)
      : [...c, { ...item, qty: 1 }]);
    showToast(`✓ ${item.name} נוסף לסל`);
  }, [showToast]);

  const changeQty = useCallback((key, delta) => {
    setCart(c => c.map(i => i.key === key ? { ...i, qty: i.qty + delta } : i).filter(i => i.qty > 0));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  // לנגישות: הפוקוס עובר לחלון שנפתח, וחוזר למקום הקודם בסגירה
  const panelRef = useRef(null);
  const openPanel = useCallback((name) => {
    if (!panelRef.current) lastFocus.current = document.activeElement;
    panelRef.current = name;
    setPanel(name);
  }, []);

  const closePanels = useCallback((restoreFocus = true) => {
    const wasOpen = panelRef.current;
    panelRef.current = null;
    setPanel(null);
    const el = lastFocus.current;
    if (wasOpen && restoreFocus && el && document.contains(el)) setTimeout(() => el.focus(), 0);
  }, []);

  useEffect(() => {
    document.body.style.overflow = panel ? 'hidden' : '';
    const onKey = (e) => { if (e.key === 'Escape') closePanels(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [panel, closePanels]);

  const value = useMemo(() => {
    const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
    return {
      cart, addItem, changeQty, clearCart,
      count: cart.reduce((s, i) => s + i.qty, 0),
      subtotal,
      hasUnpriced: cart.some(i => !i.price),
      shippingCost: (delivery) => shippingFor(subtotal, delivery),
      // תשלום מיידי רק כשכל הפריטים מתומחרים ונשמרו עם הבחירות (פריטים ישנים בסל נשלחים בוואטסאפ)
      canPayOnline: ONLINE_PAYMENT && !!ORDERS_SHEET_URL && cart.length > 0 && cart.every(i => i.price && i.ref),
      panel, openPanel, closePanels,
      toast, showToast,
    };
  }, [cart, addItem, changeQty, clearCart, panel, openPanel, closePanels, toast, showToast]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}
