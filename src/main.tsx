import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/600.css';
import './detect-form.css';
import { DetectForm } from './DetectForm.tsx';

// Hizmet işçisi formu bu cihaza kaydeder. Böylece form internet olmadan da açılır.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js'));
}

/**
 * Uyarlanan teslim: oyun efektleri ayrı dosyadır.
 * Dosya yalnız hareket isteyen ve veri tasarrufu açık olmayan cihazda iner.
 * Dosya inmezse form aynı biçimde çalışır.
 */
const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
if (!saveData && !matchMedia('(prefers-reduced-motion: reduce)').matches) void import('./fx/fx.ts').catch(() => undefined);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DetectForm />
  </StrictMode>,
);
