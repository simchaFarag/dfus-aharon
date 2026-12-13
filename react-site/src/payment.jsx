import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import SimpleLayout from './components/SimpleLayout.jsx';
import { waLink } from './utils.js';
import './styles.css';

// לכאן חברת הסליקה מחזירה את הלקוח: payment.html?result=success&order=... או ?result=cancel
const params = new URLSearchParams(location.search);
const order = (params.get('order') || '').replace(/[^\d-]/g, '');
const success = params.get('result') === 'success';

function successMessage() {
  // התשלום עבר: מרוקנים את הסל
  try { localStorage.removeItem('cart2'); } catch {}
  // פרטי ההזמנה המלאים, שנשמרו לפני המעבר לדף התשלום
  let paid = null;
  try { paid = JSON.parse(localStorage.getItem('paidOrder') || 'null'); } catch {}
  return paid && paid.order === order
    ? paid.msg + '\n\nמצרף/ת את הקבצים להדפסה:'
    : `שלום, שילמתי על הזמנה${order ? ' מס׳ ' + order : ''}. מצרף/ת את הקבצים להדפסה:`;
}

function Payment() {
  if (success) {
    document.title = 'התשלום התקבל | דפוס אהרון';
    return (
      <>
        <div className="pay-icon">✅</div>
        <h1>תודה! התשלום התקבל</h1>
        {order && <div className="pay-order">מספר הזמנה: {order}</div>}
        <p><strong>שלב אחרון:</strong> לחצו על הכפתור כדי לשלוח לנו את פרטי ההזמנה בוואטסאפ,</p>
        <p>ואם יש לכם קובץ להדפסה, צרפו אותו באותה הודעה.</p>
        <div className="pay-btns">
          <a className="btn btn-wa" target="_blank" rel="noopener" href={waLink(waText)}>💬 שליחת ההזמנה בוואטסאפ</a>
          <a className="btn btn-ghost" href="index.html">חזרה לאתר</a>
        </div>
      </>
    );
  }
  document.title = 'התשלום לא הושלם | דפוס אהרון';
  return (
    <>
      <div className="pay-icon">🛒</div>
      <h1>התשלום לא הושלם</h1>
      <p>לא חויבת. המוצרים עדיין מחכים לך בסל.</p>
      <div className="pay-btns">
        <a className="btn btn-primary" href="index.html">חזרה לסל ולתשלום</a>
        <a className="btn btn-ghost" target="_blank" rel="noopener"
          href={waLink('שלום, ניסיתי לשלם באתר ולא הצלחתי. אפשר עזרה?')}>💬 עזרה בוואטסאפ</a>
      </div>
    </>
  );
}

const waText = success ? successMessage() : '';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SimpleLayout>
      <main className="pay-result">
        <div className="container container-narrow"><Payment /></div>
      </main>
    </SimpleLayout>
  </StrictMode>,
);
