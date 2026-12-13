// ===== הגדרות העסק - לעדכן כאן =====
const WHATSAPP = '972527650094'; // מספר וואטסאפ בפורמט בינלאומי, בלי 0 בהתחלה

// מחיר משלוח: בקובץ js/pricing.js

// ===== רישום הזמנות בגוגל שיטס =====
// כל הזמנה ופנייה נשמרות גם בגיליון. הוראות ההתקנה: בקובץ google-sheets/README.txt
// אחרי ההתקנה מדביקים כאן את כתובת ה-Web App (מתחילה ב-https://script.google.com/macros/s/...)
const ORDERS_SHEET_URL = '';

// ===== תשלום באשראי (Stripe או Grow / משולם) =====
// false: ההזמנה נשלחת אלייך בוואטסאפ ואת שולחת ללקוח קישור לתשלום.
// true:  הלקוח עובר ישר לדף תשלום מאובטח. דורש את ORDERS_SHEET_URL ואת ההגדרות בקובץ google-sheets/orders.gs
// מוצרים בלי מחיר (0) תמיד נשלחים בוואטסאפ לתמחור, גם כשהתשלום פעיל.
const ONLINE_PAYMENT = false;

// true: הלקוח יכול לבחור לשלם בדולר (רק ב-Stripe). המחיר מומר לפי השער היציג של היום.
const USD_PAYMENT = true;

// ===== מוצרים, אפשרויות ומחירים: בקובץ js/catalog.js =====

// ===== המלצות =====
const reviews = [
  { name: 'מיכל כ.', product: 'כרטיסי ביקור', text: 'שירות מהיר ואדיב, האיכות מעולה והמחיר הוגן. ממליצה בחום!' },
  { name: 'יוסי ל.', product: 'רולאפ', text: 'הזמנתי רולאפ לתערוכה וקיבלתי אותו תוך יומיים. נראה מדהים, תודה רבה!' },
  { name: 'שרה מ.', product: 'הזמנות לאירוע', text: 'עזרו לי עם העיצוב והתוצאה יצאה מושלמת. בהחלט אחזור שוב.' },
];

// ===== שאלות נפוצות =====
const faqs = [
  { q: 'כמה זמן לוקחת הכנת הזמנה?', a: 'רוב העבודות מוכנות תוך 2–4 ימי עבודה מאישור הגרפיקה. יש גם אפשרות לשירות אקספרס.' },
  { q: 'אין לי קובץ מוכן. אתם יכולים לעצב?', a: 'בהחלט. יש לנו גרפיקאים שישמחו לעצב עבורכם לפי הצרכים שלכם.' },
  { q: 'באיזה פורמט לשלוח קבצים?', a: 'PDF ברזולוציה גבוהה (300dpi) עם שוליים לחיתוך של 3 מ״מ. קובץ סגור בלבד.' },
  { q: 'האם יש משלוחים?', a: 'כן, אנחנו שולחים לכל הארץ. אפשר גם לאסוף מהעסק ללא עלות.' },
  { q: 'אפשר לקבל הצעת מחיר לכמות גדולה?', a: 'כמובן. פנו אלינו בוואטסאפ או בטופס ונחזור עם הצעה משתלמת.' },
];

// ===== עזרים =====
const waLink = (text) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const money = (n) => '₪' + n.toLocaleString('he-IL', { maximumFractionDigits: 2 });
const SITE_TITLE = document.title;

// כל המוצרים ברשימה אחת, וכל מוצר יודע לאיזו קטגוריה וקבוצה הוא שייך
const allProducts = categories.flatMap(c => c.groups.flatMap(g => g.products.map(p => {
  p.cat = c; p.group = g.name;
  p.unitName = p.unitName || 'יח׳';
  p.unitSingle = p.unitSingle || 'יחידה';
  return p;
})));
const findCat = (id) => categories.find(c => c.id === id);
const findProduct = (id) => allProducts.find(p => p.id === id);
const productOptions = (p) => [...p.options, ...COMMON_OPTIONS];

const thumb = (p, i = 0) => p.images && p.images[i]
  ? `<img src="${p.images[i]}" alt="${esc(p.name)}" loading="lazy" decoding="async">` : p.cat.icon;
const catVisual = (c) => c.image ? `<img src="${c.image}" alt="${esc(c.name)}" loading="lazy" decoding="async">` : c.icon;

// מספר הזמנה ייחודי: תאריך + 4 ספרות אקראיות, למשל 261011-4827
function newOrderNo() {
  const d = new Date();
  const ymd = String(d.getFullYear()).slice(-2) + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
  return `${ymd}-${String(Math.floor(Math.random() * 10000)).padStart(4, '0')}`;
}

// שליחת שורה לגוגל שיטס (אם הוגדר). לא עוצר את ההזמנה אם נכשל.
function logToSheet(data) {
  if (!ORDERS_SHEET_URL) return;
  try {
    fetch(ORDERS_SHEET_URL, {
      method: 'POST', mode: 'no-cors', keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ ...data, time: new Date().toLocaleString('he-IL') }),
    }).catch(() => {});
  } catch {}
}
const gradient = (color) => `background:linear-gradient(135deg, ${color}, ${color}cc)`;

// ===== חישוב מחיר: calcPrice בקובץ js/pricing.js =====

// המחיר הנמוך ביותר של מוצר (עם אפשרויות ברירת המחדל), להצגת "החל מ-"
function fromPrice(p) {
  const picks = productOptions(p).map(g => g.choices[0]);
  let best = null;
  p.quantities.forEach(q => {
    const price = calcPrice(picks, q);
    if (price && (!best || price < best.price)) best = { price, old: q.old ? calcPrice(picks, { ...q, price: q.old }) : 0 };
  });
  return best;
}

// ===== כרטיס מוצר (בקטגוריה ובעמוד הבית) =====
function productCard(p) {
  const from = fromPrice(p);
  return `
  <div class="product">
    <a href="#/product/${p.id}" class="product-img" style="${gradient(p.cat.color)}">
      ${p.badge ? `<span class="sale-badge">${p.badge}</span>` : ''}
      ${thumb(p)}
    </a>
    <div class="product-body">
      <h3><a href="#/product/${p.id}">${p.name}</a></h3>
      <p>${p.short || ''}</p>
      <div class="price">
        ${from
          ? `<small>החל מ-</small><span class="now">${money(from.price)}</span>${from.old ? `<span class="old">${money(from.old)}</span>` : ''}`
          : `<small>המחיר לפי המפרט שתבחרו</small>`}
      </div>
      <div class="product-btns">
        <a href="#/product/${p.id}" class="btn btn-ghost">למידע נוסף</a>
        <a href="#/product/${p.id}/order" class="btn btn-primary">הדפיסו עכשיו</a>
      </div>
    </div>
  </div>`;
}

// ===== תפריט עליון עם תפריט נפתח =====
$('catbar').innerHTML = categories.map(c => `
  <div class="mm-item" data-cat="${c.id}">
    <a href="#/cat/${c.id}" class="mm-link">${c.name}</a>
    <div class="mm-panel">
      <div class="mm-cols">
        ${c.groups.map(g => `
          <div class="mm-col">
            <h4>${g.name}</h4>
            ${g.products.map(p => `<a href="#/product/${p.id}">${p.name}</a>`).join('')}
          </div>`).join('')}
      </div>
      <a href="#/cat/${c.id}" class="mm-all">לכל המוצרים ב${c.name} ›</a>
    </div>
  </div>`).join('');

// אחרי לחיצה בתפריט, סוגרים אותו עד שהעכבר יוצא
const catbar = document.querySelector('.catbar');
catbar.addEventListener('click', (e) => { if (e.target.closest('a')) catbar.classList.add('mm-off'); });
catbar.addEventListener('mouseleave', () => catbar.classList.remove('mm-off'));

// ===== עמוד הבית =====
$('catGrid').innerHTML = categories.map(c => `
  <a href="#/cat/${c.id}" class="cat-card">
    <div class="cat-icon">${catVisual(c)}</div>
    <h3>${c.name}</h3>
  </a>`).join('');

$('productGrid').innerHTML = BESTSELLERS.map(findProduct).filter(Boolean).map(productCard).join('');

const avatarColors = ['#1a3a8f', '#e6007e', '#00aeef', '#ff8a00'];
$('reviewsGrid').innerHTML = reviews.map((r, i) => `
  <div class="review">
    <div class="stars" role="img" aria-label="5 כוכבים">★★★★★</div>
    <p>"${r.text}"</p>
    <div class="reviewer">
      <span class="avatar" style="background:${avatarColors[i % avatarColors.length]}">${r.name[0]}</span>
      <div><strong>${r.name}</strong><small>הזמינה/הזמין: ${r.product}</small></div>
    </div>
  </div>`).join('');

$('faqList').innerHTML = faqs.map((f, i) => `
  <div class="faq-item">
    <button class="faq-q" aria-expanded="false" aria-controls="faq-a-${i}" id="faq-q-${i}">${f.q}</button>
    <div class="faq-a" id="faq-a-${i}" role="region" aria-labelledby="faq-q-${i}"><p>${f.a}</p></div>
  </div>`).join('');

$('footerCats').innerHTML = categories.slice(0, 6)
  .map(c => `<li><a href="#/cat/${c.id}">${c.name}</a></li>`).join('');

document.querySelector('#contactForm select').insertAdjacentHTML('beforeend',
  categories.map(c => `<option>${c.name}</option>`).join(''));

$('year').textContent = new Date().getFullYear();

// ===== עמוד קטגוריה =====
function renderCategory(c) {
  document.title = `${c.name} | ${SITE_TITLE}`;
  return `
  <section class="page-hero" style="${gradient(c.color)}">
    <div class="container">
      <nav class="crumbs"><a href="#">ראשי</a> › <span>${c.name}</span></nav>
      <h1>${c.name}</h1>
      <p>${c.desc || ''}</p>
      ${c.groups.length > 1 ? `<div class="group-jump">${c.groups.map((g, i) =>
        `<button type="button" data-scroll="group-${i}">${g.name}</button>`).join('')}</div>` : ''}
    </div>
  </section>
  <div class="container page-body">
    ${c.groups.map((g, i) => `
      <section class="cat-group" id="group-${i}">
        <h2>${g.name}</h2>
        <div class="product-grid">${g.products.map(productCard).join('')}</div>
      </section>`).join('')}
  </div>`;
}

// ===== עמוד מוצר =====
let cfgProduct = null; // המוצר שמוצג כרגע

function renderProduct(p) {
  document.title = `${p.name} | ${SITE_TITLE}`;
  const from = fromPrice(p);
  const images = p.images || [];
  const defaultQ = Math.min(2, p.quantities.length - 1);
  const related = p.cat.groups.flatMap(g => g.products).filter(x => x !== p).slice(0, 4);

  return `
  <div class="container page-body">
    <nav class="crumbs crumbs-dark"><a href="#">ראשי</a> › <a href="#/cat/${p.cat.id}">${p.cat.name}</a> › <span>${p.name}</span></nav>

    <div class="pp-top">
      <div class="pp-gallery">
        <div class="pp-main" id="ppMain" style="${gradient(p.cat.color)}">${thumb(p)}</div>
        ${images.length > 1 ? `<div class="pp-thumbs">${images.map((src, i) =>
          `<button type="button" data-img="${i}" class="${i ? '' : 'active'}"><img src="${src}" alt=""></button>`).join('')}</div>` : ''}
      </div>
      <div class="pp-info">
        ${p.badge ? `<span class="pp-badge">${p.badge}</span>` : ''}
        <h1>${p.name}</h1>
        <p class="pp-short">${p.short || ''}</p>
        <div class="pp-from">${from
          ? `החל מ-<strong>${money(from.price)}</strong>${from.old ? ` <s>${money(from.old)}</s>` : ''}`
          : 'המחיר מחושב לפי המפרט שתבחרו'}</div>
        <p class="pp-desc">${p.desc || ''}</p>
        ${p.features && p.features.length ? `<ul class="pp-features">${p.features.map(f => `<li>${f}</li>`).join('')}</ul>` : ''}
        <div class="pp-actions">
          <button type="button" class="btn btn-primary" data-scroll="order">הדפיסו עכשיו ›</button>
          ${p.options.some(g => g.choices.length > 1) ? `<button type="button" class="btn btn-ghost" data-scroll="examples">דוגמאות ואפשרויות</button>` : ''}
          <a href="${waLink('שלום, יש לי שאלה על ' + p.name)}" class="btn btn-ghost" target="_blank" rel="noopener">💬 שאלה בוואטסאפ</a>
        </div>
      </div>
    </div>

    ${renderExamples(p)}

    <section class="pp-config" id="order">
      <h2>בחרו את המפרט שלכם</h2>
      <form id="configForm" class="pc-layout">
        <div class="pc-options">
          ${productOptions(p).map((g, gi) => `
            <fieldset class="pc-group">
              <legend>${g.name}</legend>
              <div class="pc-chips">
                ${g.choices.map((c, ci) => `
                  <label class="pc-chip"><input type="radio" name="o${gi}" value="${ci}" ${ci === 0 ? 'checked' : ''}><span>${c.label}</span></label>`).join('')}
              </div>
              ${g.choices.some(c => c.custom) ? `
                <div class="pc-custom" hidden>
                  <label>רוחב (ס״מ)<input type="number" name="cw" min="1" max="1000" value="100"></label>
                  <span>×</span>
                  <label>גובה (ס״מ)<input type="number" name="ch" min="1" max="1000" value="100"></label>
                </div>` : ''}
            </fieldset>`).join('')}
          <fieldset class="pc-group">
            <legend>כמות (${p.unitName})</legend>
            <div class="pc-qty">
              ${p.quantities.map((q, qi) => `
                <label class="pc-qtile"><input type="radio" name="q" value="${qi}" ${qi === defaultQ ? 'checked' : ''}>
                  <span><strong>${q.qty.toLocaleString('he-IL')}</strong><small data-qp="${qi}"></small></span></label>`).join('')}
            </div>
          </fieldset>
          <fieldset class="pc-group">
            <legend>הערות להזמנה <small>(לא חובה)</small></legend>
            <textarea name="notes" rows="2" placeholder="טקסט להדפסה, צבעים, בקשות מיוחדות..."></textarea>
          </fieldset>
        </div>
        <aside class="pc-side">
          <div class="pc-summary">
            <h4>סיכום ההזמנה</h4>
            <ul id="pcSummary"></ul>
          </div>
          <div class="pc-price">
            <span>מחיר כולל מע״מ</span>
            <strong id="pcTotal"></strong>
            <small id="pcUnit"></small>
          </div>
          <button type="submit" class="btn btn-primary btn-block">🛒 הוספה לסל</button>
        </aside>
        <div class="pc-mbar">
          <strong id="pcTotalM"></strong>
          <button type="submit" class="btn btn-primary">🛒 הוספה לסל</button>
        </div>
      </form>
    </section>

    ${related.length ? `
    <section class="cat-group">
      <h2>מוצרים נוספים ב${p.cat.name}</h2>
      <div class="product-grid">${related.map(productCard).join('')}</div>
    </section>` : ''}
  </div>`;
}

// ===== דוגמאות ואפשרויות למוצר =====
// לכל קבוצת אפשרויות של המוצר יש לשונית, ובה כרטיס דוגמה לכל אפשרות.
// אפשר להוסיף לאפשרות בקטלוג תמונה והסבר: { label: 'מט', image: 'images/mat.jpg', desc: '...' }
function renderExamples(p) {
  const groups = p.options.map((g, gi) => ({ g, gi })).filter(({ g }) => g.choices.length > 1);
  if (!groups.length) return '';
  return `
  <section class="pp-examples" id="examples">
    <h2>דוגמאות ואפשרויות ל${p.name}</h2>
    <p class="ex-sub">לחצו על דוגמה כדי לבחור אותה להזמנה</p>
    <div class="ex-tabs" role="tablist">
      ${groups.map(({ g, gi }, i) => `<button type="button" role="tab" data-ex-tab="${gi}" class="${i ? '' : 'active'}">${g.name} <small>(${g.choices.length})</small></button>`).join('')}
    </div>
    ${groups.map(({ g, gi }, i) => `
      <div class="ex-grid" data-ex-panel="${gi}" ${i ? 'hidden' : ''}>
        ${g.choices.map((c, ci) => `
          <button type="button" class="ex-card" data-ex-pick="${gi}:${ci}">
            <span class="ex-visual" style="${gradient(p.cat.color)}">
              ${c.image ? `<img src="${c.image}" alt="${esc(c.label)}">` : `<span class="ex-icon">${p.cat.icon}</span><span class="ex-tag">${c.label}</span>`}
            </span>
            <span class="ex-body">
              <strong>${c.label}</strong>
              ${c.desc ? `<small>${c.desc}</small>` : ''}
              <span class="ex-cta">בחירה באפשרות הזו ›</span>
            </span>
          </button>`).join('')}
      </div>`).join('')}
  </section>`;
}

// קורא את הבחירות מהטופס
function readConfig() {
  const f = $('configForm');
  const groups = productOptions(cfgProduct);
  const picks = groups.map((g, gi) => g.choices[+f[`o${gi}`].value]);
  const custom = picks.some(c => c.custom);
  const w = custom ? Math.min(1000, Math.max(0, +f.cw.value || 0)) : 0;
  const h = custom ? Math.min(1000, Math.max(0, +f.ch.value || 0)) : 0;
  return {
    groups, picks, w, h, m2: (w * h) / 10000, q: cfgProduct.quantities[+f.q.value], notes: f.notes.value.trim(),
    // הבחירות במספרים, כדי שהשרת יוכל לחשב את המחיר בעצמו לפני תשלום
    ref: { id: cfgProduct.id, o: groups.map((g, gi) => +f[`o${gi}`].value), q: +f.q.value, w, h },
  };
}

const choiceLabel = (c, cfg) => c.custom ? `${cfg.w}×${cfg.h} ס״מ` : c.label;

function updateConfig() {
  const p = cfgProduct;
  const cfg = readConfig();
  const custom = $('configForm').querySelector('.pc-custom');
  if (custom) custom.hidden = !cfg.picks.some(c => c.custom);

  // מחיר ליד כל כמות, לפי שאר הבחירות
  p.quantities.forEach((q, qi) => {
    const price = calcPrice(cfg.picks, q, cfg.m2);
    document.querySelector(`[data-qp="${qi}"]`).textContent = price ? money(price) : '';
  });

  $('pcSummary').innerHTML = cfg.groups.map((g, gi) =>
    `<li><span>${g.name}</span><strong>${choiceLabel(cfg.picks[gi], cfg)}</strong></li>`).join('') +
    `<li><span>כמות</span><strong>${cfg.q.qty.toLocaleString('he-IL')} ${p.unitName}</strong></li>`;

  // סימון הדוגמאות שנבחרו
  document.querySelectorAll('[data-ex-pick]').forEach(card => {
    const [gi, ci] = card.dataset.exPick.split(':');
    card.classList.toggle('selected', cfg.picks[gi] === cfg.groups[gi].choices[ci]);
  });

  const total = calcPrice(cfg.picks, cfg.q, cfg.m2);
  $('pcTotal').textContent = total ? money(total) : 'המחיר יישלח אליך';
  $('pcTotalM').textContent = $('pcTotal').textContent;
  $('pcUnit').textContent = total
    ? `${money(Math.round(total / cfg.q.qty * 100) / 100)} ל${p.unitSingle}`
    : 'אפשר להזמין עכשיו, ונחזור אליך עם מחיר מדויק';
}

function bindProductPage(p) {
  cfgProduct = p;
  const f = $('configForm');
  f.addEventListener('input', updateConfig);
  f.addEventListener('submit', (e) => {
    e.preventDefault();
    const cfg = readConfig();
    const details = [`כמות: ${cfg.q.qty.toLocaleString('he-IL')} ${p.unitName}`,
      ...cfg.groups.map((g, gi) => `${g.name}: ${choiceLabel(cfg.picks[gi], cfg)}`)];
    if (cfg.notes) details.push(`הערות: ${cfg.notes}`);
    addItem({
      key: p.id + '|' + details.join('|'),
      name: p.name, details,
      price: calcPrice(cfg.picks, cfg.q, cfg.m2),
      ref: cfg.ref,
      icon: p.cat.icon, color: p.cat.color, image: (p.images || [])[0] || '',
    });
    openPanel($('cartDrawer'));
  });
  // לשוניות הדוגמאות
  document.querySelectorAll('[data-ex-tab]').forEach(btn => btn.addEventListener('click', () => {
    document.querySelectorAll('[data-ex-tab]').forEach(b => b.classList.toggle('active', b === btn));
    document.querySelectorAll('[data-ex-panel]').forEach(el => el.hidden = el.dataset.exPanel !== btn.dataset.exTab);
  }));
  // לחיצה על דוגמה בוחרת אותה בטופס ההזמנה
  document.querySelectorAll('[data-ex-pick]').forEach(card => card.addEventListener('click', () => {
    const [gi, ci] = card.dataset.exPick.split(':');
    f[`o${gi}`].value = ci;
    updateConfig();
    showToast(`✓ נבחר: ${productOptions(p)[gi].choices[ci].label}`);
  }));
  // החלפת תמונה בגלריה
  document.querySelectorAll('[data-img]').forEach(btn => btn.addEventListener('click', () => {
    $('ppMain').innerHTML = thumb(p, +btn.dataset.img);
    document.querySelectorAll('[data-img]').forEach(b => b.classList.toggle('active', b === btn));
  }));
  updateConfig();
}

// ===== ניווט בין העמודים =====
// #/cat/rollups → עמוד קטגוריה · #/product/rollup-standard → עמוד מוצר
// #/product/rollup-standard/order → עמוד מוצר, ישר לבחירת המפרט
function route() {
  closePanels();
  const [, type, id, section] = location.hash.split('/');
  const target = type === 'cat' ? findCat(id) : type === 'product' ? findProduct(id) : null;
  const activeCat = target ? (target.cat || target).id : null;
  document.querySelectorAll('.mm-item').forEach(el => el.classList.toggle('active', el.dataset.cat === activeCat));
  document.body.classList.toggle('on-product', type === 'product' && !!target);

  if (!target) {
    document.title = SITE_TITLE;
    $('viewPage').hidden = true;
    $('viewPage').innerHTML = '';
    $('viewHome').hidden = false;
    const anchor = location.hash.length > 1 && !location.hash.startsWith('#/') && document.querySelector(location.hash);
    anchor ? anchor.scrollIntoView() : window.scrollTo({ top: 0, behavior: 'instant' });
    return;
  }
  $('viewHome').hidden = true;
  $('viewPage').hidden = false;
  if (type === 'cat') {
    $('viewPage').innerHTML = renderCategory(target);
  } else {
    $('viewPage').innerHTML = renderProduct(target);
    bindProductPage(target);
  }
  section ? $(section)?.scrollIntoView({ behavior: 'instant' }) : window.scrollTo({ top: 0, behavior: 'instant' });
}
window.addEventListener('hashchange', route);

// כפתורים שגוללים לחלק בעמוד
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-scroll]');
  if (t) $(t.dataset.scroll)?.scrollIntoView({ behavior: 'smooth' });
});

// קישור "דילוג לתוכן" - מעביר את הפוקוס לתוכן שמוצג כרגע בלי לשנות עמוד
$('skipLink').addEventListener('click', (e) => {
  e.preventDefault();
  const main = $('viewPage').hidden ? $('viewHome') : $('viewPage');
  main.focus();
  main.scrollIntoView();
});

// ===== אינטראקציות בעמוד הבית =====
document.querySelectorAll('.faq-q').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.parentElement;
    const answer = item.querySelector('.faq-a');
    const isOpen = item.classList.toggle('open');
    btn.setAttribute('aria-expanded', isOpen);
    answer.style.maxHeight = isOpen ? answer.scrollHeight + 'px' : 0;
  });
});

const nav = $('nav');
$('menuToggle').addEventListener('click', () => {
  $('menuToggle').setAttribute('aria-expanded', nav.classList.toggle('open'));
});
nav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  nav.classList.remove('open');
  $('menuToggle').setAttribute('aria-expanded', 'false');
}));

// טופס - נשלח כהודעת וואטסאפ
$('contactForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const f = e.target;
  const msg = `שלום, אשמח להצעת מחיר\nשם: ${f.name.value}\nטלפון: ${f.phone.value}` +
    (f.product.value ? `\nמוצר: ${f.product.value}` : '') +
    (f.message.value ? `\nפרטים: ${f.message.value}` : '');
  logToSheet({ type: 'פנייה', name: f.name.value, phone: f.phone.value, items: f.product.value, notes: f.message.value });
  window.open(waLink(msg), '_blank');
});

// ===== סל קניות =====
// כל פריט בסל: { key, name, details[], price (0 = יתומחר בהמשך), qty, icon, color, image, ref (הבחירות במספרים) }
let cart = [];
try { cart = JSON.parse(localStorage.getItem('cart2') || '[]'); } catch { cart = []; }
if (!Array.isArray(cart)) cart = [];

function saveCart() {
  try { localStorage.setItem('cart2', JSON.stringify(cart)); } catch {}
}

const subtotal = () => cart.reduce((s, i) => s + i.price * i.qty, 0);
const hasUnpriced = () => cart.some(i => !i.price);
const shippingCost = (delivery) => shippingFor(subtotal(), delivery);
// תשלום מיידי רק כשכל הפריטים מתומחרים ונשמרו עם הבחירות (פריטים ישנים בסל נשלחים בוואטסאפ)
const canPayOnline = () => ONLINE_PAYMENT && !!ORDERS_SHEET_URL && cart.length > 0 && cart.every(i => i.price && i.ref);
const itemPrice = (i) => i.price ? money(i.price * i.qty) : 'יתומחר';
const itemLine = (i) => `${i.name}${i.qty > 1 ? ` × ${i.qty}` : ''}`;

function addItem(item) {
  const existing = cart.find(i => i.key === item.key);
  existing ? existing.qty++ : cart.push({ ...item, qty: 1 });
  saveCart();
  renderCart();
  showToast(`✓ ${item.name} נוסף לסל`);
}

function changeQty(key, delta) {
  const item = cart.find(i => i.key === key);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) cart = cart.filter(i => i.key !== key);
  saveCart();
  renderCart();
}

function renderCart() {
  const count = cart.reduce((s, i) => s + i.qty, 0);
  $('cartCount').textContent = count;
  $('cartCount').classList.toggle('show', count > 0);
  $('cartBtn').setAttribute('aria-label', count ? `סל קניות, ${count} פריטים` : 'סל קניות, ריק');

  if (!cart.length) {
    $('cartItems').innerHTML = `<div class="cart-empty"><div>🛒</div><p>הסל שלך ריק</p></div>`;
    $('cartFooter').hidden = true;
    return;
  }
  $('cartFooter').hidden = false;
  $('cartItems').innerHTML = cart.map((i, idx) => `
    <div class="cart-item">
      <div class="ci-img" style="background:${i.color}">${i.image ? `<img src="${i.image}" alt="">` : i.icon}</div>
      <div class="ci-info">
        <strong>${esc(i.name)}</strong>
        <small class="ci-details">${i.details.map(esc).join(' · ')}</small>
        <div class="qty">
          <button data-qty="${idx}" data-d="1" aria-label="הוספה">+</button>
          <span>${i.qty}</span>
          <button data-qty="${idx}" data-d="-1" aria-label="הפחתה">−</button>
        </div>
      </div>
      <div class="ci-total">
        <strong>${itemPrice(i)}</strong>
        <button class="ci-remove" data-remove="${idx}">הסרה</button>
      </div>
    </div>`).join('');
  $('cartSubtotal').textContent = money(subtotal()) + (hasUnpriced() ? ' + פריטים לתמחור' : '');
  $('checkoutBtn').textContent = canPayOnline() ? 'למעבר לתשלום' : 'להשלמת ההזמנה';
}

function renderSummary() {
  const delivery = $('checkoutForm').delivery.value;
  const ship = shippingCost(delivery);
  $('addressInput').hidden = delivery !== 'ship';
  $('addressInput').required = delivery === 'ship';
  $('shipLabel').textContent = shippingCost('ship') === 0
    ? 'חינם' : `${money(SHIPPING_PRICE)}` + (FREE_SHIPPING_FROM ? ` · חינם מעל ${money(FREE_SHIPPING_FROM)}` : '');
  $('orderSummary').innerHTML =
    cart.map(i => `<div class="cart-row"><span>${esc(itemLine(i))}<small class="sum-details">${i.details.map(esc).join(' · ')}</small></span><span>${itemPrice(i)}</span></div>`).join('') +
    `<div class="cart-row"><span>משלוח</span><span>${ship ? money(ship) : 'חינם'}</span></div>` +
    `<div class="cart-row total"><span>סה״כ${hasUnpriced() ? ' (ללא פריטים לתמחור)' : ' לתשלום'}</span><span>${money(subtotal() + ship)}</span></div>`;
  // חברת הסליקה דורשת שם פרטי ומשפחה וטלפון נייד
  const f = $('checkoutForm'), pay = canPayOnline();
  $('currencyOpts').hidden = !(pay && USD_PAYMENT);
  const usd = pay && USD_PAYMENT && f.currency.value === 'usd';
  if (usd) $('orderSummary').insertAdjacentHTML('beforeend',
    '<small class="usd-note">החיוב בדולר לפי השער היציג של היום. הסכום המדויק יופיע בדף התשלום.</small>');
  f.name.pattern = pay ? '\\s*\\S+\\s+\\S.*' : '';
  f.name.title = pay ? 'נא לכתוב שם פרטי ושם משפחה' : '';
  f.phone.pattern = pay ? '\\s*05\\d-?\\d{3}-?\\d{4}\\s*' : '0[0-9\\-]{8,11}';
  f.phone.title = pay ? 'נא לכתוב מספר נייד, למשל 050-1234567' : '';
  f.phone.placeholder = pay ? 'טלפון נייד *' : 'טלפון *';
  $('payBtn').textContent = !pay ? 'שליחת ההזמנה' : usd ? 'לתשלום מאובטח בדולר' : `לתשלום מאובטח · ${money(subtotal() + ship)}`;
}

// פתיחה וסגירה של חלונות
// לנגישות: הפוקוס עובר לחלון שנפתח, נשאר בתוכו (Tab), וחוזר למקום הקודם בסגירה
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([hidden]), select, textarea, [tabindex]:not([tabindex="-1"])';
let openEl = null, lastFocus = null;

function openPanel(el) {
  const returnTo = openEl ? lastFocus : document.activeElement;
  closePanels(false);
  el.classList.add('open'); $('overlay').classList.add('open'); document.body.style.overflow = 'hidden';
  el.setAttribute('aria-hidden', 'false');
  openEl = el; lastFocus = returnTo;
  setTimeout(() => (el.querySelector('.close-btn') || el.querySelector(FOCUSABLE))?.focus(), 50);
}
function closePanels(restoreFocus = true) {
  document.querySelectorAll('.cart-drawer, .modal').forEach(el => {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  });
  $('overlay').classList.remove('open');
  document.body.style.overflow = '';
  if (openEl && restoreFocus && lastFocus && document.contains(lastFocus)) lastFocus.focus();
  openEl = null;
}
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !openEl) return;
  const items = [...openEl.querySelectorAll(FOCUSABLE)].filter(x => x.offsetParent !== null);
  if (!items.length) return;
  const first = items[0], last = items[items.length - 1];
  if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
  else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
});

let toastTimer;
function showToast(text) {
  $('toast').textContent = text;
  $('toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('toast').classList.remove('show'), 2200);
}

document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-qty], [data-remove], [data-close]');
  if (!t) return;
  if (t.dataset.qty) changeQty(cart[+t.dataset.qty].key, +t.dataset.d);
  else if (t.dataset.remove) changeQty(cart[+t.dataset.remove].key, -Infinity);
  else if ('close' in t.dataset) closePanels();
});
$('overlay').addEventListener('click', closePanels);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closePanels(); });
$('cartBtn').addEventListener('click', () => openPanel($('cartDrawer')));
$('checkoutBtn').addEventListener('click', () => { renderSummary(); openPanel($('checkoutModal')); });
$('checkoutForm').addEventListener('change', renderSummary);

// שליחת ההזמנה
let paymentFailed = false; // אם השרת לא זמין, ההזמנה הבאה נשלחת בוואטסאפ

$('checkoutForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target;
  const delivery = f.delivery.value;
  const ship = shippingCost(delivery);
  const total = subtotal() + ship;
  const orderNo = newOrderNo();
  const unpriced = hasUnpriced();

  const orderMsg = (title, extra = []) => [
    `${title}, מס׳ ${orderNo}`,
    ...cart.map(i => `\n• ${itemLine(i)} · ${itemPrice(i)}\n${i.details.map(d => '   - ' + d).join('\n')}`),
    '',
    `משלוח: ${delivery === 'ship' ? `${ship ? money(ship) : 'חינם'}\nכתובת: ${f.address.value}` : 'איסוף עצמי'}`,
    `סה״כ: ${money(total)}${unpriced ? ' + פריטים לתמחור' : ''}`,
    ...extra,
    '',
    `שם: ${f.name.value}`,
    `טלפון: ${f.phone.value}`,
    f.email.value ? `אימייל: ${f.email.value}` : null,
    f.notes.value ? `הערות: ${f.notes.value}` : null,
  ].filter(l => l !== null).join('\n');

  // תשלום מיידי: השרת מחשב את המחיר מחדש, שומר את ההזמנה בגיליון ומחזיר קישור לדף התשלום
  if (canPayOnline() && !paymentFailed) {
    const btn = $('payBtn');
    btn.disabled = true;
    btn.textContent = 'מעביר לדף התשלום...';
    try {
      const res = await fetch(ORDERS_SHEET_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          action: 'pay', order: orderNo,
          name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(),
          delivery, address: f.address.value.trim(), notes: f.notes.value.trim(),
          currency: USD_PAYMENT ? f.currency.value : 'ils',
          items: cart.map(i => ({ name: i.name, details: i.details, qty: i.qty, ref: i.ref })),
          clientTotal: total,
        }),
      });
      const data = await res.json();
      if (!data.ok || !data.url) throw new Error(data.error || 'no url');
      // פרטי ההזמנה נשמרים כדי שבעמוד "התשלום התקבל" הלקוח ישלח אותם בוואטסאפ
      const usd = USD_PAYMENT && f.currency.value === 'usd';
      const paidMsg = orderMsg('✅ הזמנה ששולמה באשראי באתר', [`תשלום: שולם באשראי${usd ? ' (בדולר)' : ''}`]);
      try {
        sessionStorage.setItem('lastOrder', orderNo);
        localStorage.setItem('paidOrder', JSON.stringify({ order: orderNo, msg: paidMsg }));
      } catch {}
      window.location.href = data.url; // הסל מתרוקן בעמוד "התשלום התקבל"
      return;
    } catch (err) {
      console.error('payment', err);
      paymentFailed = true;
      btn.disabled = false;
      btn.textContent = 'שליחת ההזמנה בוואטסאפ';
      showToast('לא הצלחנו לפתוח את דף התשלום. אפשר לשלוח את ההזמנה בוואטסאפ ונשלח קישור לתשלום');
      return;
    }
  }

  const msg = orderMsg('🧾 הזמנה חדשה מהאתר');

  logToSheet({
    type: 'הזמנה', order: orderNo, name: f.name.value, phone: f.phone.value, email: f.email.value,
    items: cart.map(i => `${itemLine(i)} (${itemPrice(i)}): ${i.details.join(', ')}`).join('\n'),
    delivery: delivery === 'ship' ? `משלוח: ${f.address.value}` : 'איסוף עצמי',
    total: total + (unpriced ? ' + לתמחור' : ''), notes: f.notes.value,
  });

  window.open(waLink(msg), '_blank');
  cart = []; saveCart(); renderCart(); closePanels();
  showToast(unpriced ? '✓ ההזמנה נשלחה! נחזור אליך עם מחיר וקישור לתשלום' : '✓ ההזמנה נשלחה! נחזור אליך עם קישור לתשלום');
});

renderCart();
route();
