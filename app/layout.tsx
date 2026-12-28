import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/figtree';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'TasteBite', template: '%s | TasteBite' },
  applicationName: 'TasteBite',
  description: 'Honest food reviews from the people who ate it.',
};

export const viewport: Viewport = { themeColor: '#fcf8f3' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
