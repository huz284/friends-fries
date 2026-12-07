import './globals.css';
import { Toasts } from '@/components/ui';

export const metadata = { title: 'FRIEND FRIES', description: 'Good food. Good mood.' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=Poppins:wght@400;500;600;700&display=swap" rel="stylesheet" />
        <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css" />
      </head>
      <body>
        {children}
        <Toasts />
      </body>
    </html>
  );
}
