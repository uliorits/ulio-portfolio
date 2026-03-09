import '@/app/globals.css';

export const metadata = {
  title: 'Ulio Portfolio Platform',
  description: 'Personal developer and cybersecurity portfolio platform.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
