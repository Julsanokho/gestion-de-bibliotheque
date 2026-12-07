import { AuthProvider } from '../components/AuthProvider';
import Footer from '../components/Footer';
import Navbar from '../components/Navbar';
import { ToastProvider } from '../components/ToastProvider';
import './globals.css';

export const metadata = {
  title: 'Bibliothèque',
  description: 'Consultez le catalogue et gérez vos emprunts en ligne',
};

export default function RootLayout({ children }) {
  return (
    <html lang="fr">
      <body>
        <ToastProvider>
          <AuthProvider>
            <Navbar />
            <main className="container main">{children}</main>
            <Footer />
          </AuthProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
