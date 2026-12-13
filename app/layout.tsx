import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import './globals.css';

const APP_TITLE = 'HomePaint Studio';
const APP_DESCRIPTION =
  'Exterior and interior surface preparation, virtual paint visualization, real-time layout recoloring, and painting cost estimation.';

export const metadata: Metadata = {
  title: APP_TITLE,
  description: APP_DESCRIPTION,
  openGraph: {
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-gray-50 antialiased">{children}</body>
    </html>
  );
}
