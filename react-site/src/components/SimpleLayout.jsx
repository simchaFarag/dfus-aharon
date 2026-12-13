import Logo from './Logo.jsx';

// מסגרת לעמודים הנפרדים (הצהרת נגישות, תוצאת תשלום)
export default function SimpleLayout({ backButton = false, children }) {
  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Logo href="index.html" />
          {backButton && <a href="index.html" className="btn btn-ghost btn-sm">חזרה לאתר</a>}
        </div>
      </header>
      {children}
      <footer className="footer">
        <div className="footer-bottom">
          <div className="container">© {new Date().getFullYear()} דפוס אהרון · כל הזכויות שמורות</div>
        </div>
      </footer>
    </>
  );
}
