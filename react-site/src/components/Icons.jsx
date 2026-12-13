// ===== אייקונים (קו דק, בצבע הטקסט) =====
// שימוש: <Icon name="phone" />  ·  לקטגוריה: <CatIcon id="cards" />

const P = {
  clock: <><circle cx="12" cy="12" r="9.5" /><path d="M12 7v5l3.2 2" /></>,
  phone: <path d="M21.5 16.9v2.9a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 1.6 4.2 2 2 0 0 1 3.6 2h2.9a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L7.5 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />,
  chat: <path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8z" />,
  mail: <><rect x="2.5" y="4.5" width="19" height="15" rx="2" /><path d="M3 6.5l9 6.5 9-6.5" /></>,
  pin: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></>,
  cart: <><circle cx="9" cy="20.5" r="1.2" /><circle cx="18.5" cy="20.5" r="1.2" /><path d="M1.5 2.5h3.2l2.6 12.6a2 2 0 0 0 2 1.6h9a2 2 0 0 0 2-1.5l1.7-8.2H6" /></>,
  check: <path d="M20 6.5L9 17.5l-5-5" />,
  arrow: <path d="M19 12H5M11 18l-6-6 6-6" />,
  chevron: <path d="M14.5 18l-6-6 6-6" />,
  award: <><circle cx="12" cy="8.5" r="6" /><path d="M8.6 13.4L7 22l5-3 5 3-1.6-8.6" /></>,
  tag: <><path d="M20.6 13.4l-7.2 7.2a2 2 0 0 1-2.8 0L2.5 12.5v-10h10l8.1 8.1a2 2 0 0 1 0 2.8z" /><circle cx="7.5" cy="7.5" r="1.4" /></>,
  bolt: <path d="M13 2.5L4 13.5h7.5l-1 8 9-11H12z" />,
  pen: <><path d="M12 19l7-7 3 3-7 7z" /><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18z" /><path d="M2 2l7.6 7.6" /><circle cx="11" cy="11" r="2" /></>,
  lock: <><rect x="4" y="11" width="16" height="10.5" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  close: <path d="M18 6L6 18M6 6l12 12" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  truck: <><path d="M1.5 4.5h13v11h-13zM14.5 8.5h4l3 3.5v3.5h-7z" /><circle cx="6" cy="18" r="2" /><circle cx="17.5" cy="18" r="2" /></>,
  upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="M17 8l-5-5-5 5M12 3v12" /></>,
  grid: <><rect x="3" y="3" width="7.5" height="7.5" rx="1.5" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" /></>,
};

// אייקון לכל קטגוריה (לפי ה-id בקטלוג). קטגוריה חדשה בלי אייקון מקבלת מדפסת.
const CAT = {
  cards: <><rect x="2.5" y="5.5" width="19" height="13" rx="2" /><circle cx="8" cy="11" r="2" /><path d="M5.3 15.6c.6-1.3 1.5-2 2.7-2s2.1.7 2.7 2M13.5 10h5M13.5 13.2h3.5" /></>,
  rollups: <><rect x="6.5" y="2.5" width="11" height="15.5" rx="1" /><path d="M4.5 21.5h15M12 18v3.5M9.5 7h5M9.5 10h5M9.5 13h3" /></>,
  signs: <><rect x="2.5" y="4" width="19" height="10.5" rx="1.5" /><path d="M7 14.5v7M17 14.5v7M6.5 8h7M6.5 10.8h4.5" /></>,
  notebooks: <><rect x="6" y="2.5" width="13.5" height="19" rx="2" /><path d="M3.8 6.5h4.4M3.8 10.5h4.4M3.8 14.5h4.4M3.8 18.5h4.4M11.5 7.5h5" /></>,
  booklets: <path d="M12 6.5C10.5 5 8 4.5 3 4.5v14c5 0 7.5.5 9 2 1.5-1.5 4-2 9-2v-14c-5 0-7.5.5-9 2zM12 6.5v14" />,
  flyers: <><path d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z" /><path d="M14 2.5V8h5.5M8 12.5h8M8 16h5" /></>,
  stickers: <><path d="M15.5 21.5h-9a4 4 0 0 1-4-4v-11a4 4 0 0 1 4-4h11a4 4 0 0 1 4 4v9z" /><path d="M21.5 15.5h-3a3 3 0 0 0-3 3v3" /><path d="M8.5 9h.01M14.5 9h.01M8.5 13.5c.9.9 2 1.4 3 1.4" /></>,
  invoices: <><path d="M5.5 2.5h13v19l-2.2-1.5-2.1 1.5-2.2-1.5-2.2 1.5-2.1-1.5-2.2 1.5z" /><path d="M9 7.5h6M9 11h6M9 14.5h3.5" /></>,
  envelopes: <><rect x="2.5" y="5" width="19" height="14" rx="2" /><path d="M3 6.5l9 6.5 9-6.5" /></>,
  custom: <><rect x="3.5" y="8.5" width="17" height="4" rx="1" /><path d="M5 12.5v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8M12 8.5v13M12 8.5C10.5 5 7.5 4 6.5 5.5S8 8.5 12 8.5zM12 8.5c1.5-3.5 4.5-4.5 5.5-3S16 8.5 12 8.5z" /></>,
  printer: <><path d="M6.5 9V2.5h11V9" /><rect x="2.5" y="9" width="19" height="8" rx="2" /><path d="M6.5 14h11v7.5h-11z" /></>,
};

function Svg({ size = 20, strokeWidth = 1.6, children, className, ...rest }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth={strokeWidth}
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" className={className} {...rest}>
      {children}
    </svg>
  );
}

export function Icon({ name, className = '', ...rest }) {
  return <Svg className={`i-${name} ${className}`.trim()} {...rest}>{P[name]}</Svg>;
}

export function CatIcon({ id, ...rest }) {
  return <Svg {...rest}>{CAT[id] || CAT.printer}</Svg>;
}

export function Stars({ n = 5 }) {
  return (
    <span className="stars" role="img" aria-label={`${n} כוכבים`}>
      {Array.from({ length: n }, (_, i) => (
        <svg key={i} viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
          <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" />
        </svg>
      ))}
    </span>
  );
}

export function WaIcon({ size = 20 }) {
  return (
    <svg viewBox="0 0 32 32" width={size} height={size} fill="currentColor" aria-hidden="true">
      <path d="M16 3C9 3 3.3 8.7 3.3 15.7c0 2.5.7 4.9 2 7L3 29l6.5-2.1c2 1.1 4.2 1.7 6.5 1.7 7 0 12.7-5.7 12.7-12.7S23 3 16 3zm0 23.2c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.9 1.3 1.3-3.8-.3-.4c-1.2-1.8-1.9-4-1.9-6.2C4.9 9.6 9.9 4.7 16 4.7s11.1 5 11.1 11.1S22.1 26.2 16 26.2zm6.1-8.3c-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.8.2-.2.3-.9 1.1-1.1 1.3-.2.2-.4.3-.7.1-.3-.2-1.4-.5-2.7-1.7-1-.9-1.7-2-1.9-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1.1-2.6c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 2-.8 2.2-1.6.3-.8.3-1.4.2-1.6-.1-.1-.3-.2-.6-.4z" />
    </svg>
  );
}
