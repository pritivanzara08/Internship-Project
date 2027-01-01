import "@/components/layout/Header.css";
import "@/styles/adminLayout.css";
import "@/styles/cart.css";
import "@/styles/globals.css"; // or your global css
import "@/styles/ProductStyles.css";
import "@/styles/theme.css";

import "@/styles/brand.css";
import "@/styles/storefront.css";

import WhatsAppFloat from "@/components/common/WhatsAppFloat";
import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';
import { AuthProvider } from '@/context/AuthContext';
import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';

function MyApp({ Component, pageProps }: AppProps) {
  const { pathname } = useRouter();
  // Admin pages have their own layout, without the shop header and footer
  const isAdminPage = pathname.startsWith('/admin');
  const hideWhatsApp =
    isAdminPage ||
    pathname === '/login' ||
    pathname === '/signup' ||
    pathname === '/orders/[id]/invoice';

  return (
    <AuthProvider>
      {!isAdminPage && <Header />}
      <main className={isAdminPage ? undefined : "main-content"}>
        <Component {...pageProps} />
      </main>
      {!isAdminPage && <Footer />}
      {!hideWhatsApp && <WhatsAppFloat />}
    </AuthProvider>
  );
}

export default MyApp;