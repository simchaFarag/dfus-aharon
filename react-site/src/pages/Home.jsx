import { useRef, useState } from 'react';
import { BESTSELLER_IDS, CATEGORIES, findProduct } from '../catalog.js';
import { faqs, reviews } from '../config.js';
import { logToSheet, tint, waHome, waLink } from '../utils.js';
import ProductCard from '../components/ProductCard.jsx';
import { CatIcon, Icon, Stars, WaIcon } from '../components/Icons.jsx';

// [אייקון, כותרת, טקסט] - שמות האייקונים בקובץ components/Icons.jsx
const WHY = [
  ['award', 'איכות הדפסה גבוהה', 'מכונות מתקדמות וחומרים איכותיים לתוצאה מושלמת בכל הזמנה.'],
  ['tag', 'מחירים משתלמים', 'מחירים הוגנים ושקופים, בלי הפתעות, עם הנחות לכמויות.'],
  ['bolt', 'אספקה מהירה', 'רוב העבודות מוכנות תוך ימי עבודה ספורים, ויש גם שירות אקספרס.'],
  ['pen', 'עיצוב גרפי', 'אין לך קובץ מוכן? הגרפיקאים שלנו יעצבו בשבילך.'],
];

const STEPS = [
  ['בוחרים מוצר', 'בוחרים מהקטלוג או פונים אלינו עם בקשה מיוחדת.'],
  ['שולחים קובץ או מבקשים עיצוב', 'שולחים קובץ מוכן, או שאנחנו מעצבים בשבילכם.'],
  ['מקבלים הביתה', 'אחרי אישור הגרפיקה אנחנו מדפיסים, ואתם אוספים או מקבלים במשלוח.'],
];

const avatarColors = ['#0091c8', '#d1006b', '#b88400', '#111318'];

function SectionHead({ eyebrow, title, sub }) {
  return (
    <div className="section-head">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h2>{title}</h2>
      {sub && <p>{sub}</p>}
    </div>
  );
}

function FaqItem({ f, i }) {
  const [open, setOpen] = useState(false);
  const answer = useRef(null);
  return (
    <div className={`faq-item${open ? ' open' : ''}`}>
      <button className="faq-q" aria-expanded={open} aria-controls={`faq-a-${i}`} id={`faq-q-${i}`}
        onClick={() => setOpen(o => !o)}>
        <span>{f.q}</span>
        <span className="faq-sign" aria-hidden="true"><Icon name="plus" size={18} /></span>
      </button>
      <div className="faq-a" id={`faq-a-${i}`} role="region" aria-labelledby={`faq-q-${i}`} ref={answer}
        style={{ maxHeight: open ? answer.current?.scrollHeight : 0 }}>
        <p>{f.a}</p>
        {f.link && <a className="faq-link" href={f.link.href} tabIndex={open ? 0 : -1}>{f.link.label}</a>}
      </div>
    </div>
  );
}

// טופס צור קשר - נשלח כהודעת וואטסאפ
function ContactForm() {
  const submit = (e) => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget));
    const msg = `שלום, אשמח להצעת מחיר\nשם: ${f.name}\nטלפון: ${f.phone}` +
      (f.product ? `\nמוצר: ${f.product}` : '') +
      (f.message ? `\nפרטים: ${f.message}` : '');
    logToSheet({ type: 'פנייה', name: f.name, phone: f.phone, items: f.product, notes: f.message });
    window.open(waLink(msg), '_blank');
  };
  return (
    <form className="contact-form" onSubmit={submit}>
      <h3>השאירו פרטים</h3>
      <div className="form-row">
        <label className="field"><span>שם מלא</span><input type="text" name="name" autoComplete="name" required /></label>
        <label className="field"><span>טלפון</span><input type="tel" name="phone" autoComplete="tel" required /></label>
      </div>
      <label className="field"><span>מוצר</span>
        <select name="product" defaultValue="">
          <option value="">באיזה מוצר מדובר?</option>
          {CATEGORIES.map(c => <option key={c.id}>{c.name}</option>)}
        </select>
      </label>
      <label className="field"><span>פרטים נוספים</span>
        <textarea name="message" rows="4" placeholder="כמות, גודל, מועד..."></textarea>
      </label>
      <button type="submit" className="btn btn-primary btn-block btn-lg"><WaIcon size={18} /> שליחה בוואטסאפ</button>
    </form>
  );
}

// הדמיה בגיבור: גיליונות דפוס (פלייר, כרטיס ביקור, סקאלת צבעים ומדבקה). אפשר להחליף בתמונה אמיתית.
function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <div className="sheet sheet-poster">
        <div className="poster-top"><i className="dot-c" /><i className="dot-m" /><i className="dot-y" /></div>
        <div className="poster-lines"><b /><b /><b /><b className="short" /></div>
      </div>
      <div className="sheet sheet-card">
        <span className="logo-mark"><i /><i /><i /><i /></span>
        <div className="card-lines"><b /><b className="short" /></div>
      </div>
      <div className="sheet sheet-swatch">
        {['C', 'M', 'Y', 'K'].map(l => <span key={l} className={`sw sw-${l.toLowerCase()}`}><em>{l}</em></span>)}
      </div>
      <div className="sheet-sticker"><Icon name="check" size={26} strokeWidth={2.4} /></div>
    </div>
  );
}

export default function Home() {
  const productCount = (c) => c.groups.reduce((n, g) => n + g.products.length, 0);

  return (
    <>
      {/* גיבור */}
      <section className="hero">
        <div className="container hero-inner">
          <div className="hero-text">
            <span className="hero-badge"><span className="pulse" /> בית דפוס מקצועי בבני ברק</span>
            <h1>איכות<i className="d-c">.</i> מחיר<i className="d-m">.</i> שירות<i className="d-y">.</i></h1>
            <p>כרטיסי ביקור, פליירים, רולאפים, שלטים, מדבקות וכל מה שהעסק שלך צריך כדי לבלוט, בהדפסה מקצועית ובזמני אספקה מהירים.</p>
            <div className="hero-cta">
              <a href="#categories" className="btn btn-primary btn-lg">לכל המוצרים <Icon name="arrow" size={18} /></a>
              <a href="#contact" className="btn btn-line btn-lg">לקבלת הצעת מחיר</a>
            </div>
            <ul className="hero-points">
              <li><Icon name="check" size={16} strokeWidth={2.2} /> גרפיקה מקצועית</li>
              <li><Icon name="check" size={16} strokeWidth={2.2} /> אספקה מהירה</li>
              <li><Icon name="check" size={16} strokeWidth={2.2} /> מחירים הוגנים</li>
            </ul>
          </div>
          <div className="hero-visual">
            {/* להחליף בתמונה: <img src="images/hero.jpg" alt="" /> */}
            <HeroArt />
          </div>
        </div>
      </section>

      {/* כל הקטגוריות */}
      <section className="section" id="categories">
        <div className="container">
          <SectionHead eyebrow="הקטלוג" title="המוצרים שלנו" sub="כל פתרונות הדפוס לעסק ולבית, במקום אחד" />
          <div className="cat-grid">
            {CATEGORIES.map(c => (
              <a key={c.id} href={`#/cat/${c.id}`} className="cat-card">
                <div className="cat-icon tinted" style={tint(c.color)}>
                  {c.image ? <img src={c.image} alt="" loading="lazy" decoding="async" /> : <CatIcon id={c.id} size={28} />}
                </div>
                <h3>{c.name}</h3>
                <span className="cat-count">{productCount(c)} מוצרים <Icon name="arrow" size={14} /></span>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* הנמכרים ביותר */}
      <section className="section section-alt" id="bestsellers">
        <div className="container">
          <SectionHead eyebrow="פופולרי" title="הנמכרים ביותר" sub="המוצרים שהלקוחות שלנו הכי אוהבים" />
          <div className="product-grid">
            {BESTSELLER_IDS.map(findProduct).filter(Boolean).map(p => <ProductCard key={p.id} p={p} />)}
          </div>
        </div>
      </section>

      {/* למה אנחנו */}
      <section className="section" id="why">
        <div className="container">
          <SectionHead eyebrow="למה אנחנו" title="למה לבחור בדפוס אהרון?" />
          <div className="why-grid">
            {WHY.map(([icon, title, text]) => (
              <div key={title} className="why-card">
                <div className="why-icon"><Icon name={icon} size={24} /></div>
                <h3>{title}</h3><p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* איך זה עובד */}
      <section className="section section-dark">
        <div className="container">
          <SectionHead eyebrow="תהליך" title="איך מזמינים?" sub="שלושה צעדים פשוטים ואתם מסודרים" />
          <div className="steps">
            {STEPS.map(([title, text], i) => (
              <div key={title} className="step"><span className="step-num">0{i + 1}</span><h3>{title}</h3><p>{text}</p></div>
            ))}
          </div>
        </div>
      </section>

      {/* המלצות */}
      <section className="section" id="reviews">
        <div className="container">
          <SectionHead eyebrow="המלצות" title="לקוחות ממליצים" />
          <div className="reviews-grid">
            {reviews.map((r, i) => (
              <figure key={r.name} className="review">
                <Stars />
                <blockquote>{r.text}</blockquote>
                <figcaption className="reviewer">
                  <span className="avatar" style={{ background: avatarColors[i % avatarColors.length] }}>{r.name[0]}</span>
                  <div><strong>{r.name}</strong><small>הזמינה/הזמין: {r.product}</small></div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* שאלות נפוצות */}
      <section className="section section-alt" id="faq">
        <div className="container container-narrow">
          <SectionHead eyebrow="שאלות ותשובות" title="שאלות נפוצות" />
          <div className="faq">
            {faqs.map((f, i) => <FaqItem key={f.q} f={f} i={i} />)}
          </div>
        </div>
      </section>

      {/* צור קשר */}
      <section className="section" id="contact">
        <div className="container contact-grid">
          <div className="contact-info">
            <span className="eyebrow">צור קשר</span>
            <h2>רוצים הצעת מחיר?</h2>
            <p>השאירו פרטים ונחזור אליכם בהקדם, או דברו איתנו ישירות.</p>
            <ul className="contact-list">
              <li><span className="ci"><Icon name="phone" size={18} /></span><a href="tel:0527650094">052-765-0094</a></li>
              <li><span className="ci"><WaIcon size={18} /></span><a href={waHome} target="_blank" rel="noopener">וואטסאפ: 052-765-0094</a></li>
              <li><span className="ci"><Icon name="mail" size={18} /></span><a href="mailto:info@example.co.il">info@example.co.il</a></li>
              <li><span className="ci"><Icon name="pin" size={18} /></span>הרב כהנמן 136, בני ברק</li>
              <li><span className="ci"><Icon name="clock" size={18} /></span>א׳–ה׳ 9:00–18:00 · ו׳ 8:00–13:00</li>
            </ul>
          </div>
          <ContactForm />
        </div>
      </section>
    </>
  );
}
