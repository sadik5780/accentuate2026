import 'leaflet/dist/leaflet.css';
import './globals.scss';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';

export const metadata = {
  title: {
    default: 'Accentuate — Private Dining',
    template: '%s · Accentuate'
  },
  description: 'A premium private-dining experience. By invitation. By design.'
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <div className="layout">
          <Nav />
          <main>{children}</main>
          <Footer />
        </div>
      </body>
    </html>
  );
}
