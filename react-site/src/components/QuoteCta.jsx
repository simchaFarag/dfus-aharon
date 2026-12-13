import { waLink } from '../utils.js';
import { WaIcon } from './Icons.jsx';

// פס "נשמח לייעץ" בסוף עמודי הקטגוריה
export default function QuoteCta() {
  return (
    <section className="quote-cta">
      <div className="container">
        <h2>נשמח לייעץ, לעזור ולתת לכם הצעת מחיר לכל פרויקט, קטן כגדול</h2>
        <div className="quote-cta-actions">
          <a href={waLink('שלום, אשמח להצעת מחיר')} className="btn btn-accent btn-lg" target="_blank" rel="noopener">
            <WaIcon size={18} /> לקבלת הצעת מחיר
          </a>
          <a href="tel:0527650094" className="btn btn-line btn-lg">052-765-0094</a>
        </div>
      </div>
    </section>
  );
}
