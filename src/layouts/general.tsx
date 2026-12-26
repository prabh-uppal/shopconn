import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useEffect, useState } from 'react';
import { useScrollSystem } from '../components/ScrollSystem';
import { getNotifications } from '../lib/store';
import { useAuth } from '../lib/AuthContext';
import Navbar from '../components/Navbar';
import { CartDrawer } from '../components/CartDrawer';
import { ShoppingBag } from 'lucide-react';
import { useCart } from '../lib/CartContext';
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
  const { cartCount, setIsCartOpen } = useCart();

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

      {/* Floating Mobile Cart button */}
      {!hideMobileNavs && !isSearchOpen && cartCount > 0 && (
        <button
          onClick={() => setIsCartOpen(true)}
          aria-label={`Open cart with ${cartCount} items`}
          className="md:hidden fixed right-4 bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] z-50 p-3.5 bg-cta hover:bg-cta-hover text-cta-fg rounded-full shadow-modal active:scale-[0.96] transition-[transform,background-color] duration-150 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50"
        >
          <div className="relative">
            <ShoppingBag className="w-5 h-5" />
            <span className="absolute -top-2.5 -right-2.5 bg-accent text-accent-fg text-[10px] font-bold px-1.5 rounded-full border-2 border-cta flex items-center justify-center min-w-[18px] min-h-[18px] tabular-nums">
              {cartCount}
            </span>
          </div>
        </button>
      )}
    </div>
  );
};

export default GlobalLayout;
