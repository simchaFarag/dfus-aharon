import { Suspense, lazy, useLayoutEffect, useRef } from 'react';
import { findCat, findProduct, useCatalogVersion } from './catalog.js';
import { useStore } from './store.jsx';
import { useHashRoute } from './useHashRoute.js';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import CartDrawer from './components/CartDrawer.jsx';
import CheckoutModal from './components/CheckoutModal.jsx';
import Toast from './components/Toast.jsx';
import Home from './pages/Home.jsx';
import CategoryPage from './pages/CategoryPage.jsx';
import ProductPage from './pages/ProductPage.jsx';
import AdminPage from './pages/AdminPage.jsx';

// עמוד "הכנת קובץ לדפוס" נטען רק כשנכנסים אליו (ספריית ה-PDF כבדה)
const ImposePage = lazy(() => import('./pages/ImposePage.jsx'));
const PreparePage = lazy(() => import('./pages/PreparePage.jsx'));

const SITE_TITLE = document.title;

export default function App() {
  const { hash, type, id, section } = useHashRoute();
  const { panel, closePanels } = useStore();
  const catalogVersion = useCatalogVersion(); // מתעדכן כשמוצרים או מחירים משתנים
  const main = useRef(null);

  const target = type === 'cat' ? findCat(id) : type === 'product' ? findProduct(id) : null;
  const isProduct = type === 'product' && !!target;

  // בכל מעבר עמוד: סוגרים חלונות, מעדכנים כותרת וגוללים למקום הנכון
  useLayoutEffect(() => {
    closePanels();
    document.title = target ? `${target.name} | ${SITE_TITLE}` : type === 'admin' ? `ניהול | ${SITE_TITLE}` : type === 'impose' ? `הכנת קובץ לדפוס | ${SITE_TITLE}` : type === 'prepare' ? `סגירת קובץ לדפוס | ${SITE_TITLE}` : SITE_TITLE;
    document.body.classList.toggle('on-product', isProduct);
    const anchor = !target ? (hash.length > 1 && !hash.startsWith('#/') && document.getElementById(hash.slice(1)))
      : section ? document.getElementById(section) : null;
    anchor ? anchor.scrollIntoView({ behavior: 'instant' }) : window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hash]); // eslint-disable-line react-hooks/exhaustive-deps

  // קישור "דילוג לתוכן" - מעביר את הפוקוס לתוכן שמוצג כרגע
  const skipToMain = () => { main.current.focus(); main.current.scrollIntoView(); };

  return (
    <>
      <Header activeCat={target ? (target.cat || target).id : null} onSkip={skipToMain} />

      <main ref={main} tabIndex={-1}>
        {type === 'admin' && <AdminPage />}
        {type === 'impose' && <Suspense fallback={<div className="container page-body">טוען...</div>}><ImposePage /></Suspense>}
        {type === 'prepare' && <Suspense fallback={<div className="container page-body">טוען...</div>}><PreparePage /></Suspense>}
        {!target && !['admin', 'impose', 'prepare'].includes(type) && <Home />}
        {type === 'cat' && target && <CategoryPage c={target} />}
        {/* key: כשעוברים למוצר אחר או כשהמוצר עודכן, הבחירות מתאפסות */}
        {isProduct && <ProductPage key={`${target.id}:${catalogVersion}`} p={target} />}
      </main>

      <Footer />

      <div className={`overlay${panel ? ' open' : ''}`} onClick={() => closePanels()}></div>
      <CartDrawer />
      <CheckoutModal />
      <Toast />
    </>
  );
}
