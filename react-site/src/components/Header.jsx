import { useState } from 'react';
import { CATEGORIES } from '../catalog.js';
import { useStore } from '../store.jsx';
import { waHome } from '../utils.js';
import Logo from './Logo.jsx';
import { Icon, WaIcon } from './Icons.jsx';

const NAV = [
  ['#categories', 'מוצרים'],
  ['#bestsellers', 'הנמכרים ביותר'],
  ['#why', 'למה אנחנו'],
  ['#reviews', 'לקוחות ממליצים'],
  ['#faq', 'שאלות נפוצות'],
  ['#contact', 'צור קשר'],
];

// תפריט קטגוריות עם תפריט נפתח
function CatBar({ activeCat }) {
  // אחרי לחיצה בתפריט, סוגרים אותו עד שהעכבר יוצא
  const [off, setOff] = useState(false);
  return (
    <div className={`catbar${off ? ' mm-off' : ''}`}
      onClick={(e) => { if (e.target.closest('a')) setOff(true); }}
      onMouseLeave={() => setOff(false)}>
      <div className="container catbar-inner">
        {CATEGORIES.map(c => (
          <div key={c.id} className={`mm-item${c.id === activeCat ? ' active' : ''}`}>
            <a href={`#/cat/${c.id}`} className="mm-link">{c.name}</a>
            <div className="mm-panel">
              <div className="mm-cols">
                {c.groups.map(g => (
                  <div key={g.name} className="mm-col">
                    <h4>{g.name}</h4>
                    {g.products.map(p => <a key={p.id} href={`#/product/${p.id}`}>{p.name}</a>)}
                  </div>
                ))}
              </div>
              <a href={`#/cat/${c.id}`} className="mm-all">לכל המוצרים ב{c.name} <Icon name="arrow" size={16} /></a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Header({ activeCat, onSkip }) {
  const { count, openPanel } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <>
      <a href="#" className="skip-link" onClick={(e) => { e.preventDefault(); onSkip(); }}>דילוג לתוכן הראשי</a>

      <div className="topbar">
        <div className="container topbar-inner">
          <span className="topbar-hours"><Icon name="clock" size={15} /> א׳–ה׳ 9:00–18:00 · ו׳ 8:00–13:00</span>
          <span className="topbar-links">
            <a href="tel:0527650094"><Icon name="phone" size={15} /> 052-765-0094</a>
            <a href={waHome} target="_blank" rel="noopener"><WaIcon size={15} /> וואטסאפ</a>
          </span>
        </div>
      </div>

      <header className="header">
        <div className="container header-inner">
          <Logo />

          <nav className={`nav${menuOpen ? ' open' : ''}`} id="nav" aria-label="תפריט ראשי">
            {NAV.map(([href, label]) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
          </nav>

          <div className="header-actions">
            <a href={waHome} className="btn btn-line btn-sm header-wa" target="_blank" rel="noopener"><WaIcon size={18} /> הזמנה בוואטסאפ</a>
            <button className="cart-btn" onClick={() => openPanel('cart')}
              aria-label={count ? `סל קניות, ${count} פריטים` : 'סל קניות, ריק'}>
              <Icon name="cart" size={22} />
              <span className={`cart-count${count ? ' show' : ''}`}>{count}</span>
            </button>
            <button className="menu-toggle" aria-label="תפריט" aria-expanded={menuOpen} aria-controls="nav"
              onClick={() => setMenuOpen(o => !o)}>
              <span></span><span></span><span></span>
            </button>
          </div>
        </div>

        <CatBar activeCat={activeCat} />
      </header>
    </>
  );
}
