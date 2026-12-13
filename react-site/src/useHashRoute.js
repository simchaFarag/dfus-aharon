import { useEffect, useState } from 'react';

// ניווט בין העמודים לפי הכתובת אחרי #
// #/cat/rollups → עמוד קטגוריה · #/product/rollup-standard → עמוד מוצר
// #/product/rollup-standard/order → עמוד מוצר, ישר לבחירת המפרט
// #contact → עמוד הבית, גלילה לחלק "צור קשר"
export function useHashRoute() {
  const [hash, setHash] = useState(location.hash);
  useEffect(() => {
    const onChange = () => setHash(location.hash);
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  const [, type, id, section] = hash.split('/');
  return { hash, type, id, section };
}
