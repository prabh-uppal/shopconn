import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useEffect, useState } from 'react';
import { useScrollSystem } from '../components/ScrollSystem';
import { getNotifications } from '../lib/store';
import { useAuth } from '../lib/AuthContext';
import Navbar from '../components/Navbar';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { CartDrawer } from '../components/CartDrawer';
import { AuthModal } from '../components/AuthModal';
import { EmailVerificationModal } from '../components/EmailVerificationModal';
import { OnboardingModal } from '../components/OnboardingModal';
import { type AppTheme, THEME_EVENT_NAME, applyTheme, getSavedTheme } from '../lib/theme';

export interface GeneralLayoutOutletContext {
  isSearchOpen: boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
}

const GlobalLayout = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const location = useLocation();
  const { user, loading: authLoading } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);

  useScrollSystem(location.pathname + (isSearchOpen ? ':search' : ':home'));

  const [theme, setTheme] = useState<AppTheme>(() => getSavedTheme());

  useEffect(() => {
    applyTheme(theme);
  }, [theme]);

  useEffect(() => {
    const handleExternalThemeChange = (e: Event) => {
      const next = (e as CustomEvent<AppTheme>).detail;
      if (next === 'light' || next === 'dark') {
        setTheme(next);
      }
    };
    window.addEventListener(THEME_EVENT_NAME, handleExternalThemeChange);
    return () => window.removeEventListener(THEME_EVENT_NAME, handleExternalThemeChange);
  }, []);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  useEffect(() => {
    const isDetailView =
      location.pathname.startsWith('/product/') || location.pathname.startsWith('/seller/');
    if (location.pathname !== '/' && location.pathname !== '/search' && !isDetailView) {
      setIsSearchOpen(false);
      setSearchQuery('');
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!user || user.isLocalGuest) {
      setHasUnreadNotifications(false);
      return;
    }
    setHasUnreadNotifications(getNotifications().some((n) => n.userId === user.uid && !n.read));
  }, [user, location.pathname]);

  const isNotificationsView = location.pathname === '/notifications';
  const isProductDetailView = location.pathname.startsWith('/product/');
  const isCreateView = location.pathname === '/create';
  const isCheckoutView = location.pathname === '/checkout';
  const isSearchView = location.pathname === '/search';
  const hideMobileNavs =
    isNotificationsView || isProductDetailView || isCreateView || isCheckoutView;

  if (authLoading) {
    return (
      <div className="min-h-dvh bg-canvas flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col md:pl-64 xl:pl-72 min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[200] focus:px-4 focus:py-2 focus:rounded-full focus:bg-cta focus:text-cta-fg focus:text-sm focus:font-semibold focus:shadow-modal"
      >
        Skip to content
      </a>
      <Navbar
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        hasUnreadNotifications={hasUnreadNotifications}
        theme={theme}
        toggleTheme={toggleTheme}
        hideMobileNavs={hideMobileNavs}
        isSearchView={isSearchView}
      />
      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          'flex-1 bg-canvas w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
          hideMobileNavs || isSearchOpen ? '' : 'pb-24 md:pb-10',
        )}
      >
        <Outlet context={{ isSearchOpen, searchQuery, setSearchQuery }} />
      </main>
      <CartDrawer />
      <AuthModal />
      <EmailVerificationModal />
      <OnboardingModal />

      {/* Mobile bottom tab navigation (hidden on focused checkout/detail flows) */}
      {!hideMobileNavs && !isSearchOpen && <MobileBottomNav />}
    </div>
  );
};

export default GlobalLayout;
