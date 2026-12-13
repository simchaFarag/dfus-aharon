import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([hidden]), select, textarea, [tabindex]:not([tabindex="-1"])';

// חלון נגיש: כשנפתח, הפוקוס עובר אליו ונשאר בתוכו במעבר עם Tab
export function useDialog(open) {
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const el = ref.current;
    const t = setTimeout(() => (el.querySelector('.close-btn') || el.querySelector(FOCUSABLE))?.focus(), 50);
    const onKey = (e) => {
      if (e.key !== 'Tab') return;
      const items = [...el.querySelectorAll(FOCUSABLE)].filter(x => x.offsetParent !== null);
      if (!items.length) return;
      const first = items[0], last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); document.removeEventListener('keydown', onKey); };
  }, [open]);

  return ref;
}
