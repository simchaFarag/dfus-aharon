import { CATEGORIES } from '../catalog.js';
import { waHome } from '../utils.js';
import Logo from './Logo.jsx';
import { Icon, WaIcon } from './Icons.jsx';

export default function Footer() {
  return (
    <>
      <footer className="footer">
        <div className="container">
          <div className="footer-brand"><Logo light /></div>
          <div className="footer-grid">
            <div>
              <h4>אודותינו</h4>
              <p className="footer-about">בית דפוס מקצועי לעסקים ולפרטיים: איכות, מחיר ושירות. אנחנו מלווים אתכם מהרעיון והעיצוב ועד ההדפסה והמשלוח.</p>
              <a href={waHome} className="btn btn-wa btn-sm footer-wa" target="_blank" rel="noopener"><WaIcon size={18} /> דברו איתנו בוואטסאפ</a>
            </div>
            <div>
              <h4>פתרונות דפוס</h4>
              <ul className="footer-cols">
                {CATEGORIES.map(c => <li key={c.id}><a href={`#/cat/${c.id}`}>{c.name}</a></li>)}
              </ul>
            </div>
            <div>
              <h4>מידע</h4>
              <ul>
                <li><a href="#why">אודות</a></li>
                <li><a href="#faq">שאלות נפוצות</a></li>
                <li><a href="#reviews">המלצות</a></li>
                <li><a href="#contact">צור קשר</a></li>
                <li><a href="accessibility.html">הצהרת נגישות</a></li>
                <li><a href="#/prepare">סגירת קובץ לדפוס</a></li>
                <li><a href="#/impose">הכנת קובץ לדפוס</a></li>
                <li><a href="#/admin">כניסת מנהל</a></li>
              </ul>
            </div>
            <div>
              <h4>יצירת קשר</h4>
              <ul>
                <li><a href="tel:0527650094">052-765-0094</a></li>
                <li><a href="mailto:info@example.co.il">info@example.co.il</a></li>
                <li>הרב כהנמן 136, בני ברק</li>
              </ul>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <div className="container footer-bottom-inner">
            <span>© {new Date().getFullYear()} דפוס אהרון · כל הזכויות שמורות</span>
            <button type="button" className="to-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} aria-label="חזרה לראש העמוד">
              <Icon name="chevron" size={20} />
            </button>
          </div>
        </div>
      </footer>

      {/* כפתור וואטסאפ צף */}
      <a href={waHome} className="wa-float" target="_blank" rel="noopener" aria-label="וואטסאפ">
        <svg viewBox="0 0 32 32" width="30" height="30" fill="#fff"><path d="M16 3C9 3 3.3 8.7 3.3 15.7c0 2.5.7 4.9 2 7L3 29l6.5-2.1c2 1.1 4.2 1.7 6.5 1.7 7 0 12.7-5.7 12.7-12.7S23 3 16 3zm0 23.2c-2.1 0-4.1-.6-5.9-1.7l-.4-.3-3.9 1.3 1.3-3.8-.3-.4c-1.2-1.8-1.9-4-1.9-6.2C4.9 9.6 9.9 4.7 16 4.7s11.1 5 11.1 11.1S22.1 26.2 16 26.2zm6.1-8.3c-.3-.2-2-1-2.3-1.1-.3-.1-.5-.2-.8.2-.2.3-.9 1.1-1.1 1.3-.2.2-.4.3-.7.1-.3-.2-1.4-.5-2.7-1.7-1-.9-1.7-2-1.9-2.3-.2-.3 0-.5.1-.7l.5-.6c.2-.2.2-.3.3-.6.1-.2 0-.4 0-.6l-1.1-2.6c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.3-1.2 1.1-1.2 2.8s1.2 3.2 1.4 3.5c.2.2 2.4 3.6 5.8 5 .8.3 1.4.5 1.9.7.8.3 1.5.2 2.1.1.6-.1 2-.8 2.2-1.6.3-.8.3-1.4.2-1.6-.1-.1-.3-.2-.6-.4z" /></svg>
      </a>
    </>
  );
}
