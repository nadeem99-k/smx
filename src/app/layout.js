import './globals.css';

export const metadata = {
  title: 'Agnes AI Image Studio',
  description: 'Simple 2-mode AI image editing studio powered by Agnes AI with a 12-key pool.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
