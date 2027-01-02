import "@/components/layout/Header.css";
import "@/styles/adminLayout.css";
// import "@/styles/brand.css";
import "@/styles/brand.css";
import "@/styles/cart.css";
import "@/styles/globals.css"; // or your global css
import "@/styles/ProductStyles.css";
import "@/styles/theme.css";
import "@/styles/storefront.css";

import Footer from '@/components/layout/Footer';
import Header from '@/components/layout/Header';
import { AuthProvider } from '@/context/AuthContext';
import { StoreSettingsProvider, useStoreSettings } from '@/context/StoreSettingsContext';
import type { AppProps } from 'next/app';
import { useRouter } from 'next/router';

function AppShell({ Component, pageProps }: Pick<AppProps, "Component" | "pageProps">) {
  const { pathname } = useRouter();
  const { settings } = useStoreSettings();

  // Admin pages have their own layout, without the shop header and footer
  const isAdminPage = pathname.startsWith('/admin');
  const isLoginPage = pathname === '/login';

  if (!isAdminPage && !isLoginPage && settings.maintenanceMode) {
    const waDigits = settings.whatsappNumber.replace(/\D/g, "");
    return (
      <div className="sf-maintenance">
        <div className="sf-maintenance__card">
          <h1>{settings.siteName}</h1>
          <p className="sf-maintenance__title">We&apos;ll be back shortly</p>
          <p className="sf-maintenance__msg">
            {settings.maintenanceMessage ||
              "Our store is undergoing scheduled maintenance. Please check back in a little while."}
          </p>
          {waDigits && (
            <a
              href={`https://wa.me/${waDigits}`}
              target="_blank"
              rel="noopener noreferrer"
              className="sf-btn sf-btn--whatsapp"
            >
              Contact us on WhatsApp
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <>
      {!isAdminPage && settings.announcementEnabled && settings.announcementText.trim() && (
        <div className="sf-announcement-bar" role="status">
          {settings.announcementText}
        </div>
      )}
      {!isAdminPage && <Header />}
      <main className={isAdminPage ? undefined : "main-content"}>
        <Component {...pageProps} />
      </main>
      {!isAdminPage && <Footer />}
    </>
  );
}

function MyApp({ Component, pageProps }: AppProps) {
  return (
    <AuthProvider>
      <StoreSettingsProvider>
        <AppShell Component={Component} pageProps={pageProps} />
      </StoreSettingsProvider>
    </AuthProvider>
  );
}

export default MyApp;