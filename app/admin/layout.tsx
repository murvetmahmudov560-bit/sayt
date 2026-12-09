import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import '../globals.css';
import './admin.css';

export const metadata: Metadata = {
  title: 'Car Monarch Admin',
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <html lang="az"><body className="adminBody">{children}</body></html>;
}
