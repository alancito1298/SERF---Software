import type { Metadata } from 'next';
import { PanelProvider } from '@/components/panel/PanelProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'SERF — Carta digital y panel de gestión',
  description: 'Carta digital, pedidos desde mesa, reservas y gestión para hostelería.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <PanelProvider>{children}</PanelProvider>
      </body>
    </html>
  );
}
