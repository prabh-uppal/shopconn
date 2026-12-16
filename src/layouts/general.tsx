import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useEffect, useState } from 'react';
import { useScrollSystem } from '../components/ScrollSystem';
import { getNotifications } from '../lib/store';
import { useAuth } from '../lib/AuthContext';
import Navbar from '../components/Navbar';
import { CartDrawer } from '../components/CartDrawer';
import { ShoppingCart } from 'lucide-react';
import { useCart } from '../lib/CartContext';
import { AuthModal } from '../components/AuthModal';
import { EmailVerificationModal } from '../components/EmailVerificationModal';
import { OnboardingModal } from '../components/OnboardingModal';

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

  // Use our independent scroll preservation system per page
  useScrollSystem(location.pathname + (isSearchOpen ? ':search' : ':home'));

  // Global theme persistence
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('shopconn-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  useEffect(() => {
    const root = window.document.documentElement;
    if (theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.add('dark');
      root.classList.remove('light');
    }
    localStorage.setItem('shopconn-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Reset search when navigating away from the home/search path,
  // but preserve search state when viewing product or seller details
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
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col md:pl-64 xl:pl-72 min-h-screen">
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
      {/* Route container */}
      <main
        className={cn(
          'flex-1 bg-zinc-950 w-full',
          hideMobileNavs || isSearchOpen ? '' : 'pb-24 md:pb-8',
        )}
      >
        <Outlet context={{ isSearchOpen, searchQuery, setSearchQuery }} />
      </main>
      <CartDrawer />
      <AuthModal />
      <EmailVerificationModal />
      <OnboardingModal />

      {/* Floating Mobile Cart trigger button */}
      {!hideMobileNavs && !isSearchOpen && cartCount > 0 && (
        <button
          onClick={() => setIsCartOpen(true)}
          className="md:hidden fixed bottom-20 right-4 z-50 p-4 bg-purple-600 hover:bg-purple-700 text-white rounded-full shadow-2xl shadow-purple-900/40 active:scale-95 transition-all flex items-center justify-center border border-purple-500/10 cursor-pointer"
        >
          <div className="relative">
            <ShoppingCart className="w-5 h-5 animate-pulse" />
            <span className="absolute -top-3 -right-3 bg-red-500 text-white text-[9px] font-black tracking-tighter px-1.5 py-0.5 rounded-full border border-zinc-950 flex items-center justify-center min-w-[18px] min-h-[18px]">
              {cartCount}
            </span>
          </div>
        </button>
      )}
    </div>
  );
};

export default GlobalLayout;
