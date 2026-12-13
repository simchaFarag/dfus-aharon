// =====================================================================
//  קטלוג המוצרים והמחירים - כאן מעדכנים מוצרים, אפשרויות ומחירים
// =====================================================================
//
//  המבנה:  קטגוריה (בתפריט העליון)
//            → קבוצות (הכותרות בתפריט הנפתח, למשל "רולאפים", "דגלים")
//               → מוצרים (לכל מוצר יש עמוד משלו עם הסבר ובחירת אפשרויות)
//
//  איך המחיר מחושב?
//    מחיר = מחיר הכמות שנבחרה (quantities → price)
//         + תוספות של האפשרויות שנבחרו
//
//  סוגי תוספות לכל אפשרות (choice). אפשר לשלב כמה:
//    add: 20      → מוסיף 20 ₪ לכל ההזמנה
//    perUnit: 0.1 → מוסיף 0.10 ₪ לכל יחידה (למשל למינציה: 500 יח׳ = 50 ₪)
//    x: 1.3       → מכפיל את כל המחיר ב-1.3 (למשל אקספרס = 30% יותר)
//    perM2: 60    → למידה מיוחדת: 60 ₪ למ״ר, כפול מספר היחידות
//
//  מחיר מבצע: אפשר להוסיף לכמות old, למשל { qty: 500, price: 149, old: 199 }
//  כל עוד המחיר 0, באתר כתוב "המחיר יישלח אליך", והלקוח עדיין יכול להזמין.
//
//  תמונות: שמים את הקבצים בתיקייה images וכותבים במוצר
//    images: ['images/rollup-1.jpg', 'images/rollup-2.jpg']
//  התמונה הראשונה היא הראשית. בלי תמונה מוצג האייקון.
//
//  דוגמאות: בעמוד כל מוצר מוצגות דוגמאות לכל האפשרויות שלו.
//  אפשר להוסיף לכל אפשרות תמונה והסבר קצר, למשל:
//    { label: 'מט', add: 0, image: 'images/lam-mat.jpg', desc: 'מראה רך ויוקרתי, בלי השתקפויות' }
//
//  בעמוד קטגוריה (אופציונלי, מוסיפים לקטגוריה עצמה ליד desc):
//    hero: 'images/rollups-hero.jpg'      → תמונת רקע לבאנר הכהה בראש העמוד
//    gallery: ['images/work-1.jpg', ...]  → גלריית "מהעבודות שלנו" (בלי תמונות היא לא מוצגת)
//
//  badge: תווית על המוצר, למשל 'מבצע' או 'הכי נמכר'
//  unitName / unitSingle: שם היחידה (ברירת מחדל: יח׳ / יחידה)
// =====================================================================


// ===== קבוצות אפשרויות =====
// אפשרות שמופיעה בכמה מוצרים מוגדרת כאן פעם אחת.
// שינוי מחיר כאן משפיע על כל המוצרים שמשתמשים בה.
// אם צריך מחיר שונה למוצר מסוים, מעתיקים את האפשרות ונותנים לה שם חדש.
const OPT = {
  // --- כללי ---
  sides: { name: 'הדפסה', choices: [
    { label: 'צד אחד', add: 0 },
    { label: 'דו צדדי', add: 0 },
  ]},
  lamination: { name: 'למינציה', choices: [
    { label: 'ללא', add: 0 },
    { label: 'מט', add: 0 },
    { label: 'מבריקה', add: 0 },
  ]},

  // --- כרטיסי ביקור ומגנטים ---
  cardSize: { name: 'גודל', choices: [
    { label: 'סטנדרטי 9×5 ס״מ', add: 0 },
    { label: 'אירופאי 8.5×5.5 ס״מ', add: 0 },
  ]},
  cardPaper: { name: 'סוג נייר', choices: [
    { label: 'כרומו מט 350 גרם', add: 0 },
    { label: 'כרומו מבריק 350 גרם', add: 0 },
    { label: 'בריסטול 300 גרם', add: 0 },
  ]},
  premiumPaper: { name: 'סוג נייר', choices: [
    { label: 'כרומו עבה 450 גרם', add: 0 },
    { label: 'נייר בטקסטורה', add: 0 },
    { label: 'נייר ממוחזר', add: 0 },
  ]},
  cardLamination: { name: 'למינציה', choices: [
    { label: 'ללא', add: 0 },
    { label: 'מט', add: 0 },
    { label: 'מבריקה', add: 0 },
    { label: 'סופט טאץ׳ (קטיפתי)', add: 0 },
  ]},
  premiumFinish: { name: 'גימור מיוחד', choices: [
    { label: 'ללא', add: 0 },
    { label: 'לכה בולטת (ספוט UV)', add: 0 },
    { label: 'הטבעה בזהב', add: 0 },
    { label: 'הטבעה בכסף', add: 0 },
  ]},
  magnetSize: { name: 'גודל', choices: [
    { label: '9×5 ס״מ (כרטיס ביקור)', add: 0 },
    { label: '10×7 ס״מ', add: 0 },
    { label: '15×10 ס״מ', add: 0 },
    { label: '21×15 ס״מ (A5)', add: 0 },
  ]},
  carMagnetSize: { name: 'גודל', choices: [
    { label: '30×20 ס״מ', add: 0 },
    { label: '40×30 ס״מ', add: 0 },
    { label: '50×30 ס״מ', add: 0 },
    { label: '60×40 ס״מ', add: 0 },
  ]},

  // --- רולאפים ודגלים ---
  rollupMaterial: { name: 'חומר הדפסה', choices: [
    { label: 'PVC מט', add: 0 },
    { label: 'בד פוליאסטר (ללא בוהק)', add: 0 },
  ]},
  rollupStand: { name: 'מתקן', choices: [
    { label: 'סטנדרטי + תיק נשיאה', add: 0 },
    { label: 'פרימיום + תיק נשיאה', add: 0 },
  ]},
  flagShape: { name: 'צורה', choices: [
    { label: 'מפרש', add: 0 },
    { label: 'טיפה', add: 0 },
    { label: 'מלבן', add: 0 },
  ]},
  flagSize: { name: 'גובה', choices: [
    { label: 'S – כ-2.2 מ׳', add: 0 },
    { label: 'M – כ-2.8 מ׳', add: 0 },
    { label: 'L – כ-3.4 מ׳', add: 0 },
    { label: 'XL – כ-4.5 מ׳', add: 0 },
  ]},
  flagBase: { name: 'בסיס', choices: [
    { label: 'רגל צולבת + משקולת מים (לרצפה)', add: 0 },
    { label: 'יתד (לדשא ולחול)', add: 0 },
    { label: 'בסיס בטון', add: 0 },
  ]},

  // --- באנרים ושלטים ---
  bannerSize: { name: 'מידה', choices: [
    { label: '50×100 ס״מ', add: 0 },
    { label: '100×200 ס״מ', add: 0 },
    { label: '100×300 ס״מ', add: 0 },
    { label: '200×300 ס״מ', add: 0 },
    { label: 'מידה מיוחדת', custom: true, perM2: 0 },
  ]},
  bannerFinish: { name: 'גימור', choices: [
    { label: 'עיניות לתלייה', add: 0 },
    { label: 'כיס לצינור', add: 0 },
    { label: 'חיתוך נקי ללא גימור', add: 0 },
  ]},
  signSize: { name: 'מידה', choices: [
    { label: '30×20 ס״מ', add: 0 },
    { label: '40×30 ס״מ', add: 0 },
    { label: '70×50 ס״מ', add: 0 },
    { label: '100×70 ס״מ', add: 0 },
    { label: 'מידה מיוחדת', custom: true, perM2: 0 },
  ]},
  signHang: { name: 'התקנה', choices: [
    { label: 'ללא', add: 0 },
    { label: 'סקוטש דו צדדי', add: 0 },
    { label: 'חורים לתלייה', add: 0 },
  ]},

  // --- מחברות ופולדרים ---
  notebookSize: { name: 'גודל', choices: [
    { label: 'A4', add: 0 },
    { label: 'A5', add: 0 },
    { label: 'A6 (כיס)', add: 0 },
  ]},
  notebookPages: { name: 'מספר דפים', choices: [
    { label: '40 דפים', add: 0 },
    { label: '60 דפים', add: 0 },
    { label: '80 דפים', add: 0 },
    { label: '100 דפים', add: 0 },
  ]},
  notebookInner: { name: 'דפים פנימיים', choices: [
    { label: 'שורות', add: 0 },
    { label: 'משבצות', add: 0 },
    { label: 'חלקים', add: 0 },
    { label: 'הדפסה אישית', add: 0 },
  ]},

  // --- חוברות ---
  bookSize: { name: 'גודל', choices: [
    { label: 'A4', add: 0 },
    { label: 'A5', add: 0 },
    { label: 'ריבועי 21×21 ס״מ', add: 0 },
  ]},
  innerPaper: { name: 'נייר פנים', choices: [
    { label: 'אופסט 80 גרם', add: 0 },
    { label: 'כרומו 115 גרם', add: 0 },
    { label: 'כרומו 150 גרם', add: 0 },
  ]},
  bookCover: { name: 'כריכה', choices: [
    { label: 'כמו הפנים', add: 0 },
    { label: 'כרומו 300 גרם + למינציה מט', add: 0 },
    { label: 'כרומו 300 גרם + למינציה מבריקה', add: 0 },
  ]},

  // --- פליירים ---
  flyerSize: { name: 'גודל', choices: [
    { label: 'A6 (10×15 ס״מ)', add: 0 },
    { label: 'A5 (15×21 ס״מ)', add: 0 },
    { label: 'A4 (21×30 ס״מ)', add: 0 },
    { label: 'DL (10×21 ס״מ)', add: 0 },
  ]},
  flyerPaper: { name: 'סוג נייר', choices: [
    { label: 'כרומו מט 135 גרם', add: 0 },
    { label: 'כרומו מבריק 135 גרם', add: 0 },
    { label: 'כרומו 170 גרם', add: 0 },
    { label: 'כרומו 300 גרם (עבה)', add: 0 },
  ]},

  // --- מדבקות ---
  stickerShape: { name: 'צורה', choices: [
    { label: 'עגולה', add: 0 },
    { label: 'ריבועית', add: 0 },
    { label: 'מלבנית', add: 0 },
    { label: 'אליפסה', add: 0 },
  ]},
  stickerSize: { name: 'גודל', choices: [
    { label: '3 ס״מ', add: 0 },
    { label: '4 ס״מ', add: 0 },
    { label: '5 ס״מ', add: 0 },
    { label: '7 ס״מ', add: 0 },
    { label: '10 ס״מ', add: 0 },
  ]},
  stickerSupply: { name: 'אספקה', choices: [
    { label: 'על גיליונות', add: 0 },
    { label: 'בגליל', add: 0 },
  ]},

  // --- פנקסים ---
  bookletSize: { name: 'גודל', choices: [
    { label: 'A4', add: 0 },
    { label: 'A5', add: 0 },
  ]},
  copies: { name: 'מספר העתקים', choices: [
    { label: 'מקור + העתק', add: 0 },
    { label: 'מקור + 2 העתקים', add: 0 },
    { label: 'מקור + 3 העתקים', add: 0 },
  ]},
  sets: { name: 'סטים בפנקס', choices: [
    { label: '50 סטים', add: 0 },
    { label: '100 סטים', add: 0 },
  ]},
  numbering: { name: 'מספור', choices: [
    { label: 'ממוספר', add: 0 },
    { label: 'ללא מספור', add: 0 },
  ]},
  inkColor: { name: 'צבע הדפסה', choices: [
    { label: 'שחור', add: 0 },
    { label: 'צבע אחד (לוגו בצבע)', add: 0 },
    { label: 'צבע מלא', add: 0 },
  ]},

  // --- מעטפות ---
  envWindow: { name: 'חלון', choices: [
    { label: 'ללא חלון', add: 0 },
    { label: 'עם חלון', add: 0 },
  ]},
  envSeal: { name: 'סגירה', choices: [
    { label: 'רגילה', add: 0 },
    { label: 'הדבקה עצמית (סטריפ)', add: 0 },
  ]},
  envPrint: { name: 'הדפסה', choices: [
    { label: 'צבע אחד', add: 0 },
    { label: 'צבע מלא', add: 0 },
  ]},
};

// אפשרויות שמופיעות בכל המוצרים (בסוף הרשימה)
const COMMON_OPTIONS = [
  { name: 'קובץ להדפסה', choices: [
    { label: 'יש לי קובץ מוכן', add: 0 },
    { label: 'אני צריך/ה עיצוב גרפי', add: 0 },
  ]},
  { name: 'זמן הכנה', choices: [
    { label: 'רגיל (3–5 ימי עבודה)', add: 0 },
    { label: 'אקספרס (24 שעות)', x: 1 },
  ]},
];


// ===== קטגוריות ומוצרים =====
const categories = [
  // ------------------------------------------------------------------
  {
    id: 'cards', name: 'כרטיסי ביקור ומגנטים', icon: '💳', color: '#1a3a8f', image: '',
    desc: 'כרטיסי ביקור ומגנטים איכותיים שמשאירים רושם, מהסטנדרטי ועד הפרימיום.',
    groups: [
      { name: 'כרטיסי ביקור', products: [
        {
          id: 'cards-standard', name: 'כרטיס ביקור סטנדרטי', badge: 'הכי נמכר', images: [],
          short: 'כרומו 350 גרם, צד אחד או דו צדדי',
          desc: 'כרטיס הביקור הקלאסי לכל עסק. מודפס בצבע מלא על כרומו 350 גרם איכותי, עם אפשרות ללמינציה שמגינה על הכרטיס ומעניקה לו מראה יוקרתי.',
          features: ['נייר עבה ואיכותי 350 גרם', 'הדפסה בצבע מלא', 'מוכן תוך 3 ימי עבודה'],
          options: [OPT.cardSize, OPT.cardPaper, OPT.sides, OPT.cardLamination],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }, { qty: 2000, price: 0 }],
        },
        {
          id: 'cards-premium', name: 'כרטיס ביקור פרימיום', images: [],
          short: 'נייר עבה במיוחד, לכה בולטת והטבעה',
          desc: 'לעסקים שרוצים לבלוט. נייר עבה במיוחד או נייר בטקסטורה, עם גימורים מיוחדים כמו לכה בולטת (ספוט UV) או הטבעה בזהב ובכסף.',
          features: ['נייר 450 גרם או נייר בטקסטורה', 'לכה בולטת והטבעות מתכתיות', 'מראה ותחושה יוקרתיים'],
          options: [OPT.cardSize, OPT.premiumPaper, OPT.sides, OPT.cardLamination, OPT.premiumFinish],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }],
        },
        {
          id: 'cards-square', name: 'כרטיס ביקור ריבועי', images: [],
          short: '5.5×5.5 ס״מ, עיצוב שונה ובולט',
          desc: 'כרטיס ביקור בפורמט ריבועי שתופס את העין. מתאים במיוחד למעצבים, צלמים ועסקים יצירתיים.',
          features: ['גודל 5.5×5.5 ס״מ', 'כרומו 350 גרם', 'אפשרות ללמינציה'],
          options: [OPT.cardPaper, OPT.sides, OPT.cardLamination],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }],
        },
      ]},
      { name: 'מגנטים', products: [
        {
          id: 'magnets-fridge', name: 'מגנטים למקרר', images: [],
          short: 'המגנט שנשאר מול העיניים של הלקוח',
          desc: 'מגנט ממותג עם הלוגו והפרטים של העסק, שהלקוחות שומרים על המקרר. פרסום שעובד כל יום מחדש.',
          features: ['מגנט איכותי ועבה', 'הדפסה בצבע מלא', 'מגוון גדלים'],
          options: [OPT.magnetSize, OPT.lamination],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }],
        },
        {
          id: 'magnets-car', name: 'מגנט לרכב', images: [],
          short: 'שלט מגנטי לדלת הרכב, מוסר בקלות',
          desc: 'שלט מגנטי עבה לדלת הרכב, שהופך את הרכב לשלט נע. מוסר ומודבק מחדש בשנייה, בלי לפגוע בצבע.',
          features: ['מגנט עבה במיוחד לנסיעה', 'עמיד במים ובשמש', 'מוסר בלי להשאיר סימנים'],
          options: [OPT.carMagnetSize],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 4, price: 0 }, { qty: 10, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'rollups', name: 'רולאפים ודגלים', icon: '🪧', color: '#00aeef', image: '',
    desc: 'מערכות תצוגה ניידות לתערוכות, כנסים, חנויות ואירועים.',
    groups: [
      { name: 'רולאפים', products: [
        {
          id: 'rollup-standard', name: 'רולאפ סטנדרטי 85×200', badge: 'הכי נמכר', images: [],
          short: 'הדפסה ומתקן כולל תיק נשיאה',
          desc: 'רולאפ בגודל הסטנדרטי, שנפתח ונסגר תוך שניות. מגיע עם מתקן אלומיניום ותיק נשיאה, מוכן לתערוכה, לכנס או לחלון הראווה.',
          features: ['גודל 85×200 ס״מ', 'מתקן אלומיניום + תיק נשיאה', 'הרכבה בפחות מדקה', 'הדפסה חדה בצבע מלא'],
          options: [OPT.rollupMaterial, OPT.rollupStand],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 3, price: 0 }, { qty: 5, price: 0 }, { qty: 10, price: 0 }],
        },
        {
          id: 'rollup-wide', name: 'רולאפ רחב', images: [],
          short: '100 או 120 ס״מ רוחב, לנראות גדולה יותר',
          desc: 'רולאפ רחב שתופס יותר שטח ומושך יותר תשומת לב. מתאים לדוכנים ולאולמות גדולים.',
          features: ['רוחב 100 או 120 ס״מ', 'מתקן יציב + תיק נשיאה', 'הדפסה בצבע מלא'],
          options: [
            { name: 'גודל', choices: [{ label: '100×200 ס״מ', add: 0 }, { label: '120×200 ס״מ', add: 0 }] },
            OPT.rollupMaterial, OPT.rollupStand,
          ],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 3, price: 0 }, { qty: 5, price: 0 }],
        },
        {
          id: 'rollup-xl', name: 'רולאפ ענק 150×200', images: [],
          short: 'רקע לבמה, לצילומים ולתערוכות',
          desc: 'רולאפ ענק שמשמש גם כרקע לבמה, לצילומים ולאירועים. נראה מרשים ונפתח בקלות כמו רולאפ רגיל.',
          features: ['גודל 150×200 ס״מ', 'מתקן כבד ויציב', 'מתאים כרקע לצילום ולבמה'],
          options: [OPT.rollupMaterial],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 3, price: 0 }],
        },
        {
          id: 'rollup-print', name: 'הדפסה בלבד לרולאפ קיים', images: [],
          short: 'יש לכם מתקן? מחליפים רק את ההדפסה',
          desc: 'כבר יש לכם מתקן רולאפ? אנחנו מדפיסים רק את היריעה, ואתם מחליפים אותה בקלות או מביאים אלינו להחלפה.',
          features: ['חיסכון בעלות המתקן', 'מתאים לרוב המתקנים בשוק'],
          options: [
            { name: 'גודל', choices: [{ label: '85×200 ס״מ', add: 0 }, { label: '100×200 ס״מ', add: 0 }, { label: '120×200 ס״מ', add: 0 }, { label: '150×200 ס״מ', add: 0 }] },
            OPT.rollupMaterial,
          ],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }],
        },
      ]},
      { name: 'דגלים ומערכות תצוגה', products: [
        {
          id: 'beach-flag', name: 'דגל מפרש', images: [],
          short: 'דגל מתנופף לכניסה לעסק ולאירועים',
          desc: 'דגל מפרש מבד שמתנופף ברוח ונראה מרחוק. מושלם לכניסה לעסק, לאירועי חוץ ולתערוכות.',
          features: ['בד פוליאסטר עמיד', 'מוט מתקפל + תיק נשיאה', 'מגוון בסיסים לכל משטח'],
          options: [OPT.flagShape, OPT.flagSize, OPT.flagBase, OPT.sides],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 4, price: 0 }, { qty: 10, price: 0 }],
        },
        {
          id: 'x-banner', name: 'X-באנר', images: [],
          short: 'מעמד תצוגה קל וזול',
          desc: 'מעמד תצוגה קל משקל בצורת X, חלופה חסכונית לרולאפ. מגיע עם תיק נשיאה.',
          features: ['קל ונוח לנשיאה', 'חלופה חסכונית לרולאפ'],
          options: [{ name: 'גודל', choices: [{ label: '60×160 ס״מ', add: 0 }, { label: '80×180 ס״מ', add: 0 }] }],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }],
        },
        {
          id: 'display-wall', name: 'קיר תצוגה טלסקופי', images: [],
          short: 'רקע ענק לדוכן, כנס או במה',
          desc: 'קיר תצוגה גדול שמורכב בקלות ויוצר רקע ממותג לדוכן בתערוכה, לכנס או לבמה.',
          features: ['מתקן טלסקופי מתכוונן', 'הדפסה על בד ללא בוהק', 'תיק נשיאה'],
          options: [{ name: 'גודל', choices: [{ label: '240×230 ס״מ', add: 0 }, { label: '300×230 ס״מ', add: 0 }, { label: '240×300 ס״מ', add: 0 }] }],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }],
        },
        {
          id: 'table-cover', name: 'מפת שולחן ממותגת', images: [],
          short: 'מפה מודפסת לדוכן ולתערוכה',
          desc: 'מפה מבד עם הלוגו שלכם, שהופכת כל שולחן לדוכן ממותג ומקצועי.',
          features: ['בד עמיד שאפשר לכבס', 'הדפסה בצבע מלא'],
          options: [{ name: 'סוג', choices: [{ label: 'מפה מלאה לשולחן 180×75', add: 0 }, { label: 'מפה מלאה לשולחן 120×60', add: 0 }, { label: 'ראנר (פס) בלבד', add: 0 }] }],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'signs', name: 'באנרים ושלטים', icon: '🏷️', color: '#ff8a00', image: '',
    desc: 'באנרים ושלטים לחוץ ולפנים, בכל מידה ובכל חומר.',
    groups: [
      { name: 'באנרים', products: [
        {
          id: 'banner-pvc', name: 'באנר PVC', images: [],
          short: 'לתלייה בחוץ, עמיד בשמש ובגשם',
          desc: 'באנר מ-PVC עבה ועמיד לתלייה על גדרות, חזיתות ואירועים. עמיד בשמש, ברוח ובגשם.',
          features: ['עמיד לשימוש בחוץ', 'עיניות לתלייה קלה', 'כל מידה שתרצו'],
          options: [OPT.bannerSize, OPT.bannerFinish],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }, { qty: 10, price: 0 }],
        },
        {
          id: 'banner-mesh', name: 'באנר רשת', images: [],
          short: 'מחורר, הרוח עוברת דרכו',
          desc: 'באנר מחורר שהרוח עוברת דרכו, ולכן מתאים לגדרות, פיגומים ומקומות חשופים לרוח.',
          features: ['לא נקרע ברוח', 'מתאים לגדרות ולפיגומים'],
          options: [OPT.bannerSize, OPT.bannerFinish],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }],
        },
      ]},
      { name: 'שלטים', products: [
        {
          id: 'sign-kappa', name: 'שלט קאפה', images: [],
          short: 'קל ונקי, לשימוש בפנים',
          desc: 'שלט קל משקל מלוח קאפה (קצף), מתאים לתצוגה בתוך חנויות, משרדים ואירועים.',
          features: ['קל לתלייה', 'מראה נקי ומקצועי'],
          options: [OPT.signSize, { name: 'עובי', choices: [{ label: '5 מ״מ', add: 0 }, { label: '10 מ״מ', add: 0 }] }, OPT.signHang],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }, { qty: 10, price: 0 }],
        },
        {
          id: 'sign-polycarbonate', name: 'שלט פוליקרבונט', images: [],
          short: 'חסכוני ועמיד, גם לחוץ',
          desc: 'שלט פלסטיק גלי חסכוני ועמיד, מתאים לשילוט זמני בחוץ ולשלטי נדל״ן.',
          features: ['עמיד במים', 'מחיר חסכוני'],
          options: [OPT.signSize, OPT.sides, OPT.signHang],
          quantities: [{ qty: 1, price: 0 }, { qty: 5, price: 0 }, { qty: 10, price: 0 }, { qty: 25, price: 0 }],
        },
        {
          id: 'sign-dibond', name: 'שלט דיבונד (אלומיניום)', images: [],
          short: 'שלט קשיח ויוקרתי לחזית העסק',
          desc: 'שלט אלומיניום קשיח ועמיד במיוחד, לחזית העסק ולשילוט קבוע בחוץ.',
          features: ['עמיד לשנים', 'מראה יוקרתי', 'מתאים לחוץ'],
          options: [OPT.signSize, OPT.signHang],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }],
        },
        {
          id: 'sign-perspex', name: 'שלט פרספקס', images: [],
          short: 'שקוף ויוקרתי, עם ריווחים לקיר',
          desc: 'שלט פרספקס שקוף ומבריק, שנראה יוקרתי במיוחד בכניסה למשרד ולקליניקה.',
          features: ['מראה יוקרתי', 'אפשרות לריווחים מהקיר'],
          options: [OPT.signSize, { name: 'עובי', choices: [{ label: '3 מ״מ', add: 0 }, { label: '5 מ״מ', add: 0 }, { label: '8 מ״מ', add: 0 }] },
            { name: 'התקנה', choices: [{ label: 'ללא', add: 0 }, { label: 'ריווחים מהקיר (סטנדאופים)', add: 0 }] }],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'notebooks', name: 'מחברות ופולדרים', icon: '📒', color: '#2a4fb8', image: '',
    desc: 'מחברות ופולדרים ממותגים לעסקים, לכנסים ולמוסדות.',
    groups: [
      { name: 'מחברות', products: [
        {
          id: 'notebook-soft', name: 'מחברת כריכה רכה', images: [],
          short: 'מחברת ממותגת קלה וחסכונית',
          desc: 'מחברת עם כריכה מודפסת בעיצוב שלכם. מתנה מצוינת ללקוחות, לעובדים ולמשתתפי כנסים.',
          features: ['כריכה בעיצוב אישי', 'בחירת סוג הדפים'],
          options: [OPT.notebookSize, OPT.notebookPages, OPT.notebookInner,
            { name: 'כריכה (חיבור)', choices: [{ label: 'סיכות', add: 0 }, { label: 'ספירלה', add: 0 }] }, OPT.lamination],
          quantities: [{ qty: 25, price: 0 }, { qty: 50, price: 0 }, { qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }],
        },
        {
          id: 'notebook-hard', name: 'מחברת כריכה קשה', images: [],
          short: 'מחברת יוקרתית ועמידה',
          desc: 'מחברת עם כריכה קשה ועמידה, למראה יוקרתי ולשימוש ארוך.',
          features: ['כריכה קשה', 'מראה יוקרתי'],
          options: [OPT.notebookSize, OPT.notebookPages, OPT.notebookInner,
            { name: 'כריכה (חיבור)', choices: [{ label: 'ספירלה', add: 0 }, { label: 'דבק (כמו ספר)', add: 0 }] }, OPT.lamination],
          quantities: [{ qty: 25, price: 0 }, { qty: 50, price: 0 }, { qty: 100, price: 0 }, { qty: 250, price: 0 }],
        },
      ]},
      { name: 'פולדרים', products: [
        {
          id: 'folder', name: 'פולדר ממותג', images: [],
          short: 'פולדר A4 עם כיס פנימי',
          desc: 'פולדר מקצועי לדפי A4 עם כיס פנימי, להצעות מחיר, חומרים שיווקיים וכנסים.',
          features: ['מתאים לדפי A4', 'כיס פנימי', 'חריץ לכרטיס ביקור'],
          options: [
            { name: 'כיסים', choices: [{ label: 'כיס אחד', add: 0 }, { label: 'שני כיסים', add: 0 }] },
            { name: 'חריץ לכרטיס ביקור', choices: [{ label: 'כן', add: 0 }, { label: 'לא', add: 0 }] },
            OPT.sides, OPT.lamination,
          ],
          quantities: [{ qty: 50, price: 0 }, { qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'booklets', name: 'חוברות וקטלוגים', icon: '📖', color: '#0f9d75', image: '',
    desc: 'חוברות, קטלוגים, מגזינים ותפריטים בהדפסה מקצועית.',
    groups: [
      { name: 'חוברות', products: [
        {
          id: 'booklet-staple', name: 'חוברת סיכות', images: [],
          short: 'קטלוגים ומגזינים עד 64 עמודים',
          desc: 'החוברת הנפוצה ביותר, מחוברת בסיכות. מתאימה לקטלוגים, מגזינים, תוכניות אירוע וחוברות הדרכה.',
          features: ['עד 64 עמודים', 'מגוון סוגי נייר', 'אפשרות לכריכה עבה'],
          options: [OPT.bookSize,
            { name: 'מספר עמודים', choices: ['8', '12', '16', '20', '24', '32', '48', '64'].map(n => ({ label: n, add: 0 })) },
            OPT.innerPaper, OPT.bookCover],
          quantities: [{ qty: 25, price: 0 }, { qty: 50, price: 0 }, { qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }],
        },
        {
          id: 'booklet-glue', name: 'חוברת בכריכה דבק', images: [],
          short: 'גב מרובע, נראה כמו ספר',
          desc: 'חוברת בכריכה דבוקה עם גב מרובע, שנראית כמו ספר. מתאימה לחוברות עבות, ספרים וקטלוגים גדולים.',
          features: ['גב מרובע ומקצועי', 'מתאים לחוברות עבות'],
          options: [OPT.bookSize,
            { name: 'מספר עמודים', choices: ['48', '64', '80', '100', '150', '200'].map(n => ({ label: n, add: 0 })) },
            OPT.innerPaper, OPT.bookCover],
          quantities: [{ qty: 10, price: 0 }, { qty: 25, price: 0 }, { qty: 50, price: 0 }, { qty: 100, price: 0 }, { qty: 250, price: 0 }],
        },
        {
          id: 'booklet-spiral', name: 'חוברת ספירלה', images: [],
          short: 'נפתחת עד הסוף, נוחה לעבודה',
          desc: 'חוברת עם ספירלה שנפתחת לגמרי ונשארת פתוחה. מתאימה למדריכים, חוברות עבודה ומצגות.',
          features: ['נפתחת 360 מעלות', 'כריכה שקופה מגינה'],
          options: [OPT.bookSize,
            { name: 'מספר עמודים', choices: ['20', '40', '60', '80', '100'].map(n => ({ label: n, add: 0 })) },
            OPT.innerPaper, OPT.sides],
          quantities: [{ qty: 5, price: 0 }, { qty: 10, price: 0 }, { qty: 25, price: 0 }, { qty: 50, price: 0 }, { qty: 100, price: 0 }],
        },
      ]},
      { name: 'תפריטים', products: [
        {
          id: 'menus', name: 'תפריטים למסעדות', images: [],
          short: 'עמידים, למינציה או PVC',
          desc: 'תפריטים למסעדות, בתי קפה ואירועים, עמידים לשימוש יומיומי.',
          features: ['עמיד בכתמים', 'אפשרות ל-PVC רחיץ'],
          options: [
            { name: 'גודל', choices: [{ label: 'A4', add: 0 }, { label: 'A3 מתקפל ל-A4', add: 0 }, { label: 'DL (10×21 ס״מ)', add: 0 }] },
            { name: 'חומר', choices: [{ label: 'כרומו 300 גרם + למינציה', add: 0 }, { label: 'PVC רחיץ', add: 0 }] },
            OPT.sides,
          ],
          quantities: [{ qty: 10, price: 0 }, { qty: 25, price: 0 }, { qty: 50, price: 0 }, { qty: 100, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'flyers', name: 'פליירים ופוסטרים', icon: '📄', color: '#e6007e', image: '',
    desc: 'פליירים, עלונים ופוסטרים בצבעים חדים, לכל מטרה.',
    groups: [
      { name: 'פליירים ועלונים', products: [
        {
          id: 'flyers', name: 'פליירים', badge: 'הכי נמכר', images: [],
          short: 'A6 עד A4, צד אחד או דו צדדי',
          desc: 'פליירים לפרסום העסק, למבצעים ולאירועים. הדפסה חדה בצבע מלא על מגוון סוגי נייר.',
          features: ['מגוון גדלים', 'נייר מט או מבריק', 'מחירים משתלמים לכמויות'],
          options: [OPT.flyerSize, OPT.flyerPaper, OPT.sides],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }, { qty: 2500, price: 0 }, { qty: 5000, price: 0 }],
        },
        {
          id: 'brochures', name: 'עלון מתקפל', images: [],
          short: 'מקופל לשניים או לשלושה',
          desc: 'עלון מקופל עם מקום להרבה מידע: תפריטים, הצגת שירותים ומחירונים.',
          features: ['קיפול לשניים או לשלושה', 'מקום להרבה מידע'],
          options: [
            { name: 'גודל וקיפול', choices: [{ label: 'A4 מקופל לשלושה', add: 0 }, { label: 'A4 מקופל לחצי', add: 0 }, { label: 'A3 מקופל לחצי', add: 0 }] },
            OPT.flyerPaper,
          ],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }, { qty: 2500, price: 0 }],
        },
      ]},
      { name: 'פוסטרים', products: [
        {
          id: 'posters', name: 'פוסטרים', images: [],
          short: 'A3 עד 70×100, נייר או נייר צילום',
          desc: 'פוסטרים להדבקה ולתלייה, לפרסום אירועים, לחנויות ולעיצוב הבית.',
          features: ['עד 70×100 ס״מ', 'נייר כרומו או נייר צילום'],
          options: [
            { name: 'גודל', choices: [{ label: 'A3 (30×42)', add: 0 }, { label: 'A2 (42×60)', add: 0 }, { label: '50×70 ס״מ', add: 0 }, { label: '70×100 ס״מ', add: 0 }] },
            { name: 'סוג נייר', choices: [{ label: 'כרומו 170 גרם', add: 0 }, { label: 'נייר צילום מבריק', add: 0 }, { label: 'נייר צילום מט', add: 0 }] },
          ],
          quantities: [{ qty: 1, price: 0 }, { qty: 5, price: 0 }, { qty: 10, price: 0 }, { qty: 50, price: 0 }, { qty: 100, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'stickers', name: 'מדבקות', icon: '⭐', color: '#7b2ff7', image: '',
    desc: 'מדבקות למוצרים, לאריזות ולמיתוג, בכל צורה ובכל חומר.',
    groups: [
      { name: 'מדבקות לפי צורה', products: [
        {
          id: 'stickers-paper', name: 'מדבקות נייר', images: [],
          short: 'עגולות, ריבועיות ומלבניות',
          desc: 'מדבקות נייר חסכוניות לאריזות, למוצרים ולמיתוג. מגוון צורות וגדלים.',
          features: ['מחיר חסכוני', 'מגוון צורות', 'אפשרות למינציה'],
          options: [OPT.stickerShape, OPT.stickerSize, OPT.lamination, OPT.stickerSupply],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }, { qty: 2500, price: 0 }],
        },
        {
          id: 'stickers-vinyl', name: 'מדבקות ויניל', images: [],
          short: 'עמידות במים, לבן או שקוף',
          desc: 'מדבקות ויניל עמידות במים ובשמש, מתאימות לבקבוקים, למוצרים שנשמרים במקרר ולשימוש בחוץ.',
          features: ['עמידות במים', 'לבן, שקוף או מטאלי'],
          options: [OPT.stickerShape, OPT.stickerSize,
            { name: 'חומר', choices: [{ label: 'ויניל לבן', add: 0 }, { label: 'ויניל שקוף', add: 0 }, { label: 'מטאלי כסף', add: 0 }, { label: 'מטאלי זהב', add: 0 }] },
            OPT.lamination, OPT.stickerSupply],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }, { qty: 2500, price: 0 }],
        },
        {
          id: 'stickers-diecut', name: 'מדבקות בחיתוך צורני', images: [],
          short: 'חיתוך לפי קו הלוגו',
          desc: 'מדבקות שנחתכות בדיוק לפי צורת הלוגו או העיצוב שלכם, בלי רקע מיותר.',
          features: ['חיתוך מדויק לפי הצורה', 'ויניל עמיד'],
          options: [
            { name: 'גודל', choices: [{ label: 'עד 5 ס״מ', add: 0 }, { label: 'עד 7 ס״מ', add: 0 }, { label: 'עד 10 ס״מ', add: 0 }, { label: 'עד 15 ס״מ', add: 0 }] },
            { name: 'חומר', choices: [{ label: 'ויניל לבן', add: 0 }, { label: 'ויניל שקוף', add: 0 }] },
            OPT.lamination,
          ],
          quantities: [{ qty: 50, price: 0 }, { qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }],
        },
      ]},
      { name: 'מדבקות גדולות', products: [
        {
          id: 'stickers-window', name: 'מדבקות לחלון ולרכב', images: [],
          short: 'לחלון הראווה, לרכב ולקיר',
          desc: 'מדבקות גדולות לחלונות ראווה, לרכבים ולקירות, בכל מידה.',
          features: ['כל מידה', 'עמידות בחוץ'],
          options: [OPT.signSize,
            { name: 'חומר', choices: [{ label: 'ויניל לבן', add: 0 }, { label: 'ויניל שקוף', add: 0 }, { label: 'וואן-וויי (רואים מבפנים החוצה)', add: 0 }] }],
          quantities: [{ qty: 1, price: 0 }, { qty: 2, price: 0 }, { qty: 5, price: 0 }, { qty: 10, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'invoices', name: 'פנקסים וחשבוניות', icon: '🧾', color: '#0f9d75', image: '',
    desc: 'פנקסים ממוספרים עם הלוגו והפרטים של העסק.',
    groups: [
      { name: 'פנקסים', products: [
        {
          id: 'invoice-book', name: 'פנקס חשבוניות מס', images: [],
          short: 'ממוספר, עם הלוגו והפרטים שלכם',
          desc: 'פנקס חשבוניות מס על נייר כימי, ממוספר ועם פרטי העסק. כל ההעתקים יוצאים בכתיבה אחת.',
          features: ['נייר כימי, בלי קרבון', 'מספור רץ', 'לוגו ופרטי העסק'],
          unitName: 'פנקסים', unitSingle: 'פנקס',
          options: [
            { name: 'סוג', choices: [{ label: 'חשבונית מס', add: 0 }, { label: 'חשבונית מס / קבלה', add: 0 }] },
            OPT.bookletSize, OPT.copies, OPT.sets, OPT.numbering, OPT.inkColor,
          ],
          quantities: [{ qty: 5, price: 0 }, { qty: 10, price: 0 }, { qty: 20, price: 0 }, { qty: 50, price: 0 }],
        },
        {
          id: 'receipt-book', name: 'פנקס קבלות', images: [],
          short: 'נייר כימי, ממוספר',
          desc: 'פנקס קבלות על נייר כימי, ממוספר ועם פרטי העסק.',
          features: ['נייר כימי', 'מספור רץ'],
          unitName: 'פנקסים', unitSingle: 'פנקס',
          options: [OPT.bookletSize, OPT.copies, OPT.sets, OPT.numbering, OPT.inkColor],
          quantities: [{ qty: 5, price: 0 }, { qty: 10, price: 0 }, { qty: 20, price: 0 }, { qty: 50, price: 0 }],
        },
        {
          id: 'work-order-book', name: 'פנקס הזמנות עבודה / תעודות משלוח', images: [],
          short: 'מותאם אישית לעסק שלכם',
          desc: 'פנקסים להזמנות עבודה, תעודות משלוח, הצעות מחיר וכל טופס שהעסק צריך.',
          features: ['עיצוב מותאם לעסק', 'נייר כימי'],
          unitName: 'פנקסים', unitSingle: 'פנקס',
          options: [
            { name: 'סוג', choices: [{ label: 'הזמנת עבודה', add: 0 }, { label: 'תעודת משלוח', add: 0 }, { label: 'הצעת מחיר', add: 0 }, { label: 'טופס אחר', add: 0 }] },
            OPT.bookletSize, OPT.copies, OPT.sets, OPT.numbering, OPT.inkColor,
          ],
          quantities: [{ qty: 5, price: 0 }, { qty: 10, price: 0 }, { qty: 20, price: 0 }, { qty: 50, price: 0 }],
        },
      ]},
    ],
  },
  // ------------------------------------------------------------------
  {
    id: 'envelopes', name: 'מעטפות', icon: '✉️', color: '#d62839', image: '',
    desc: 'מעטפות ממותגות לדואר, להזמנות ולמשרד.',
    groups: [
      { name: 'מעטפות', products: [
        {
          id: 'env-american', name: 'מעטפה אמריקאית', images: [],
          short: '11×23 ס״מ, לדף A4 מקופל לשלושה',
          desc: 'המעטפה הנפוצה למשרד, לדף A4 מקופל לשלושה. עם הלוגו והפרטים של העסק.',
          features: ['גודל 11×23 ס״מ', 'עם חלון או בלי'],
          options: [OPT.envWindow, OPT.envSeal, OPT.envPrint],
          quantities: [{ qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }, { qty: 2500, price: 0 }],
        },
        {
          id: 'env-c5', name: 'מעטפה C5', images: [],
          short: '16×23 ס״מ, לדף A4 מקופל לחצי',
          desc: 'מעטפה בגודל בינוני, לדף A4 מקופל לחצי ולהזמנות.',
          features: ['גודל 16×23 ס״מ'],
          options: [OPT.envWindow, OPT.envSeal, OPT.envPrint],
          quantities: [{ qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }, { qty: 2500, price: 0 }],
        },
        {
          id: 'env-c4', name: 'מעטפה C4', images: [],
          short: '23×32 ס״מ, לדף A4 שלם',
          desc: 'מעטפה גדולה לדף A4 שלם, בלי קיפול. מתאימה לחוזים, קטלוגים ומסמכים.',
          features: ['גודל 23×32 ס״מ', 'מסמכים בלי קיפול'],
          options: [OPT.envWindow, OPT.envSeal, OPT.envPrint],
          quantities: [{ qty: 100, price: 0 }, { qty: 250, price: 0 }, { qty: 500, price: 0 }, { qty: 1000, price: 0 }],
        },
      ]},
    ],
  },
];

// ===== הנמכרים ביותר בעמוד הבית =====
// רשימת מזהים (id) של מוצרים מהקטלוג למעלה
const BESTSELLERS = ['cards-standard', 'flyers', 'rollup-standard', 'banner-pvc', 'stickers-paper', 'invoice-book', 'magnets-fridge', 'folder'];
