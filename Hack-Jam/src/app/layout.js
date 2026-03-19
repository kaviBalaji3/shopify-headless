import '../styles/globals.css';
import Header from './components/Header';

export const metadata = {
  title: 'Headless Store',
  description: 'Headless Shopify Store',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}
