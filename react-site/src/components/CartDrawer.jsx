import { itemPrice, useStore } from '../store.jsx';
import { useDialog } from '../useDialog.js';
import { money, tint } from '../utils.js';
import { CatIcon, Icon } from './Icons.jsx';

export default function CartDrawer() {
  const { cart, changeQty, subtotal, hasUnpriced, canPayOnline, panel, openPanel, closePanels } = useStore();
  const open = panel === 'cart';
  const ref = useDialog(open);

  return (
    <aside ref={ref} className={`cart-drawer${open ? ' open' : ''}`} role="dialog" aria-modal="true" aria-label="סל קניות" aria-hidden={!open}>
      <div className="drawer-head">
        <h3>סל הקניות שלי</h3>
        <button className="close-btn" onClick={() => closePanels()} aria-label="סגירה"><Icon name="close" size={20} /></button>
      </div>

      <div className="cart-items">
        {!cart.length && <div className="cart-empty"><div className="cart-empty-icon"><Icon name="cart" size={30} /></div><p>הסל שלך ריק</p><button className="btn btn-line btn-sm" onClick={() => closePanels()}>להתחלת קניות</button></div>}
        {cart.map(i => (
          <div key={i.key} className="cart-item">
            <div className="ci-img tinted" style={tint(i.color)}>{i.image ? <img src={i.image} alt="" /> : i.catId ? <CatIcon id={i.catId} size={26} /> : i.icon}</div>
            <div className="ci-info">
              <strong>{i.name}</strong>
              <small className="ci-details">{i.details.join(' · ')}</small>
              <div className="qty">
                <button onClick={() => changeQty(i.key, 1)} aria-label="הוספה"><Icon name="plus" size={14} /></button>
                <span>{i.qty}</span>
                <button onClick={() => changeQty(i.key, -1)} aria-label="הפחתה"><Icon name="minus" size={14} /></button>
              </div>
            </div>
            <div className="ci-total">
              <strong>{itemPrice(i)}</strong>
              <button className="ci-remove" onClick={() => changeQty(i.key, -Infinity)}>הסרה</button>
            </div>
          </div>
        ))}
      </div>

      {cart.length > 0 && (
        <div className="cart-footer">
          <div className="cart-row"><span>סכום ביניים</span><strong>{money(subtotal) + (hasUnpriced ? ' + פריטים לתמחור' : '')}</strong></div>
          <button className="btn btn-primary btn-block" onClick={() => openPanel('checkout')}>
            {canPayOnline ? 'למעבר לתשלום' : 'להשלמת ההזמנה'}
          </button>
          <button className="btn-link" onClick={() => closePanels()}>להמשך קניות</button>
        </div>
      )}
    </aside>
  );
}
