import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

const page = (file) => fileURLToPath(new URL(file, import.meta.url));

export default defineConfig({
  // נתיבים יחסיים, כדי שהאתר יעבוד בכל תיקייה בשרת
  base: './',
  plugins: [react()],
  build: {
    rollupOptions: {
      // שלושה עמודים: האתר, הצהרת הנגישות, ועמוד "התשלום התקבל" (חברת הסליקה מחזירה ל-payment.html)
      input: {
        main: page('index.html'),
        accessibility: page('accessibility.html'),
        payment: page('payment.html'),
      },
    },
  },
});
