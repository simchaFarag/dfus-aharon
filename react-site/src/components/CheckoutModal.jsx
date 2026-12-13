import { useRef, useState } from 'react';
import { ORDERS_SHEET_URL, USD_PAYMENT } from '../config.js';
import { SHIPPING } from '../catalog.js';
import { itemLine, itemPrice, useStore } from '../store.jsx';
import { useDialog } from '../useDialog.js';
import { logToSheet, money, newOrderNo, waLink } from '../utils.js';
import { Icon } from './Icons.jsx';

const EMPTY = { name: '', phone: '', email: '', delivery: 'pickup', address: '', notes: '', currency: 'ils' };

export default function CheckoutModal() {
  const { cart, subtotal, hasUnpriced, shippingCost, canPayOnline: pay, clearCart, panel, closePanels, showToast } = useStore();
  const open = panel === 'checkout';
  const ref = useDialog(open);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const paymentFailed = useRef(false); // אם השרת לא זמין, ההזמנה הבאה נשלחת בוואטסאפ
  const [failed, setFailed] = useState(false);

  const set = (e) => setF(cur => ({ ...cur, [e.target.name]: e.target.value }));
  const ship = shippingCost(f.delivery);
  const total = subtotal + ship;
  const usd = pay && USD_PAYMENT && f.currency === 'usd';
  const shipLabel = shippingCost('ship') === 0
    ? 'חינם' : money(SHIPPING.price) + (SHIPPING.freeFrom ? ` · חינם מעל ${money(SHIPPING.freeFrom)}` : '');

  const payLabel = busy ? 'מעביר לדף התשלום...'
    : failed ? 'שליחת ההזמנה בוואטסאפ'
    : !pay ? 'שליחת ההזמנה'
    : usd ? 'לתשלום מאובטח בדולר'
    : `לתשלום מאובטח · ${money(total)}`;

  const submit = async (e) => {
    e.preventDefault();
    const orderNo = newOrderNo();

    const orderMsg = (title, extra = []) => [
      `${title}, מס׳ ${orderNo}`,
      ...cart.map(i => `\n• ${itemLine(i)} · ${itemPrice(i)}\n${i.details.map(d => '   - ' + d).join('\n')}`),
      '',
      `משלוח: ${f.delivery === 'ship' ? `${ship ? money(ship) : 'חינם'}\nכתובת: ${f.address}` : 'איסוף עצמי'}`,
      `סה״כ: ${money(total)}${hasUnpriced ? ' + פריטים לתמחור' : ''}`,
      ...extra,
      '',
      `שם: ${f.name}`,
      `טלפון: ${f.phone}`,
      f.email ? `אימייל: ${f.email}` : null,
      f.notes ? `הערות: ${f.notes}` : null,
    ].filter(l => l !== null).join('\n');

    // תשלום מיידי: השרת מחשב את המחיר מחדש, שומר את ההזמנה בגיליון ומחזיר קישור לדף התשלום
    if (pay && !paymentFailed.current) {
      setBusy(true);
      try {
        const res = await fetch(ORDERS_SHEET_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'pay', order: orderNo,
            name: f.name.trim(), phone: f.phone.trim(), email: f.email.trim(),
            delivery: f.delivery, address: f.address.trim(), notes: f.notes.trim(),
            currency: USD_PAYMENT ? f.currency : 'ils',
            items: cart.map(i => ({ name: i.name, details: i.details, qty: i.qty, ref: i.ref })),
            clientTotal: total,
          }),
        });
        const data = await res.json();
        if (!data.ok || !data.url) throw new Error(data.error || 'no url');
        // פרטי ההזמנה נשמרים כדי שבעמוד "התשלום התקבל" הלקוח ישלח אותם בוואטסאפ
        const paidMsg = orderMsg('✅ הזמנה ששולמה באשראי באתר', [`תשלום: שולם באשראי${usd ? ' (בדולר)' : ''}`]);
        try {
          sessionStorage.setItem('lastOrder', orderNo);
          localStorage.setItem('paidOrder', JSON.stringify({ order: orderNo, msg: paidMsg }));
        } catch {}
        window.location.href = data.url; // הסל מתרוקן בעמוד "התשלום התקבל"
      } catch (err) {
        console.error('payment', err);
        paymentFailed.current = true;
        setFailed(true);
        setBusy(false);
        showToast('לא הצלחנו לפתוח את דף התשלום. אפשר לשלוח את ההזמנה בוואטסאפ ונשלח קישור לתשלום');
      }
      return;
    }

    logToSheet({
      type: 'הזמנה', order: orderNo, name: f.name, phone: f.phone, email: f.email,
      items: cart.map(i => `${itemLine(i)} (${itemPrice(i)}): ${i.details.join(', ')}`).join('\n'),
      delivery: f.delivery === 'ship' ? `משלוח: ${f.address}` : 'איסוף עצמי',
      total: total + (hasUnpriced ? ' + לתמחור' : ''), notes: f.notes,
    });

    window.open(waLink(orderMsg('🧾 הזמנה חדשה מהאתר')), '_blank');
    clearCart();
    closePanels();
    showToast(hasUnpriced ? '✓ ההזמנה נשלחה! נחזור אליך עם מחיר וקישור לתשלום' : '✓ ההזמנה נשלחה! נחזור אליך עם קישור לתשלום');
  };

  // חברת הסליקה דורשת שם פרטי ומשפחה וטלפון נייד
  return (
    <div ref={ref} className={`modal${open ? ' open' : ''}`} role="dialog" aria-modal="true" aria-labelledby="checkoutTitle" aria-hidden={!open}>
      <form className="modal-box" onSubmit={submit}>
        <div className="drawer-head">
          <h3 id="checkoutTitle">פרטי הזמנה</h3>
          <button type="button" className="close-btn" onClick={() => closePanels()} aria-label="סגירה"><Icon name="close" size={20} /></button>
        </div>
        <div className="modal-body">
          <div className="form-row">
            <input name="name" placeholder="שם מלא *" required value={f.name} onChange={set}
              pattern={pay ? '\\s*\\S+\\s+\\S.*' : undefined} title={pay ? 'נא לכתוב שם פרטי ושם משפחה' : undefined} />
            <input name="phone" type="tel" placeholder={pay ? 'טלפון נייד *' : 'טלפון *'} required value={f.phone} onChange={set}
              pattern={pay ? '\\s*05\\d-?\\d{3}-?\\d{4}\\s*' : '0[0-9\\-]{8,11}'} title={pay ? 'נא לכתוב מספר נייד, למשל 050-1234567' : undefined} />
          </div>
          <input name="email" type="email" placeholder="אימייל (לקבלת חשבונית)" value={f.email} onChange={set} />

          <div className="delivery-opts">
            <label className="opt"><input type="radio" name="delivery" value="pickup" checked={f.delivery === 'pickup'} onChange={set} />
              <span><strong>איסוף עצמי</strong><small>הרב כהנמן 136, בני ברק · חינם</small></span></label>
            <label className="opt"><input type="radio" name="delivery" value="ship" checked={f.delivery === 'ship'} onChange={set} />
              <span><strong>משלוח עד הבית</strong><small>{shipLabel}</small></span></label>
          </div>
          {f.delivery === 'ship' && (
            <input name="address" placeholder="כתובת למשלוח (רחוב, מספר, עיר) *" required value={f.address} onChange={set} />
          )}
          <textarea name="notes" rows="3" placeholder="הערות להזמנה (טקסט לעיצוב, צבעים, האם יש קובץ מוכן...)" value={f.notes} onChange={set} />

          <div className="order-summary">
            {cart.map(i => (
              <div key={i.key} className="cart-row">
                <span>{itemLine(i)}<small className="sum-details">{i.details.join(' · ')}</small></span>
                <span>{itemPrice(i)}</span>
              </div>
            ))}
            <div className="cart-row"><span>משלוח</span><span>{ship ? money(ship) : 'חינם'}</span></div>
            <div className="cart-row total"><span>סה״כ{hasUnpriced ? ' (ללא פריטים לתמחור)' : ' לתשלום'}</span><span>{money(total)}</span></div>
            {usd && <small className="usd-note">החיוב בדולר לפי השער היציג של היום. הסכום המדויק יופיע בדף התשלום.</small>}
          </div>
          {pay && USD_PAYMENT && (
            <div className="currency-opts">
              <span>מטבע לתשלום:</span>
              <label><input type="radio" name="currency" value="ils" checked={f.currency === 'ils'} onChange={set} /> ₪ שקל</label>
              <label><input type="radio" name="currency" value="usd" checked={f.currency === 'usd'} onChange={set} /> $ דולר</label>
            </div>
          )}
          <p className="secure-note"><Icon name="lock" size={15} /> התשלום מתבצע בדף מאובטח של חברת הסליקה. את קובצי ההדפסה תוכלו לשלוח לנו בוואטסאפ אחרי ההזמנה.</p>
        </div>
        <div className="modal-foot">
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>{payLabel}</button>
        </div>
      </form>
    </div>
  );
}
