import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Letterboxd Picker',
  description: 'Pick what to watch from your Letterboxd watchlist',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0d0d0f] text-white antialiased">{children}</body>
    </html>
  );
}
