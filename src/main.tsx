import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/600.css';
import './detect-form.css';
import { DetectForm } from './DetectForm.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DetectForm />
  </StrictMode>,
);
