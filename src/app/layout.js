import './globals.css';

export const metadata = {
  title: 'BRA',
  description: 'BRA instant photo editing & enhancement studio.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
