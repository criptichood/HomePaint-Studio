'use client';

import App from '@/App';
import { AppProvider } from '@/contexts/AppContext';

export default function ClientAppShell() {
  return (
    <AppProvider>
      <App />
    </AppProvider>
  );
}
