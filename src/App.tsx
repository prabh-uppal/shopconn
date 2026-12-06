
import { BrowserRouter as Router, Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { CartProvider, useCart } from './lib/CartContext';
import { CartDrawer } from './components/CartDrawer';
import { CheckoutPage } from './components/CheckoutPage';
import {useState,useEffect} from "react";
import { OrderConfirmationPage } from './components/OrderConfirmationPage';
import Feed from './components/Feed';
import UploadProduct from './components/UploadProduct';
import Profile from './components/Profile';
import SellerProfile from './components/SellerProfile';
import ProductDetail from './components/ProductDetail';
import Navbar from './components/Navbar';
import NotificationsPage from './components/NotificationsPage';
import OrdersPage from './components/OrdersPage';
import ShopsPage from './components/ShopsPage';
import SearchPage from './components/SearchPage';
import { ShoppingBag, Search, Package, Store, Bell, LogOut, PlusSquare, Home, User, ShoppingCart, Sun, Moon, Clapperboard } from 'lucide-react';
import { cn } from './lib/utils';
import { getNotifications } from './lib/store';
import { useScrollSystem } from './components/ScrollSystem';
const Header: React.FC<{ 
  onSearchToggle: () => void; 
  isSearchOpen: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  hasUnreadNotifications: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}> = ({ onSearchToggle, isSearchOpen, searchQuery, setSearchQuery, hasUnreadNotifications, theme, toggleTheme }) => (
  <header className="relative z-30 bg-zinc-950 px-4 py-3 max-w-2xl mx-auto w-full border-b border-zinc-900/40">
    <div className="flex items-center justify-between gap-4">
      {!isSearchOpen ? (
        <>
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 bg-white rounded-xl p-0.5 shadow-lg shadow-purple-900/25 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/Glossy_Purple_Shopping_Bag_Logo_07f0d43a.png"
                alt="SHOPCONN logo"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-xl sm:text-2xl font-logo font-extrabold text-white tracking-wide">SHOPCONN</h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-zinc-900 text-zinc-400 hover:text-white transition-all border border-purple-900/20 hover:border-purple-500/30 flex items-center justify-center cursor-pointer"
              title={theme === 'dark' ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === 'dark' ? <Sun className="w-5 h-5 text-amber-500 animate-pulse" /> : <Moon className="w-5 h-5 text-purple-400" />}
            </button>
            <Link 
              to="/notifications" 
              className="p-2 rounded-xl bg-zinc-900 text-zinc-400 hover:text-white transition-all relative flex items-center justify-center"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {hasUnreadNotifications && (
                <span className="absolute top-1 right-1.5 w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
              )}
            </Link>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center gap-3 animate-in fade-in slide-in-from-right-2 duration-300">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-4 h-4" />
            <input 
              autoFocus
              type="text" 
              placeholder="Search products, shops..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-zinc-900 text-white rounded-xl border border-zinc-800 shadow-sm focus:ring-2 focus:ring-purple-500 transition-all outline-none placeholder:text-zinc-600 text-sm"
            />
          </div>
          <button 
            onClick={onSearchToggle}
            className="text-sm font-bold text-zinc-500 hover:text-white px-2"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  </header>
);

// Dedicated SearchPage component imported from ./components/SearchPage above

// Active OrdersPage component imported from ./components/OrdersPage above


// Actual component is imported above

const AppContent = () => {
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const location = useLocation();
  const { user, logout, loading: authLoading } = useAuth();
  const { cartCount, setIsCartOpen } = useCart();
  const [searchQuery, setSearchQuery] = useState('');
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
  const navigate = useNavigate();
  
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
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  // Reset search when navigating away from the home/search path,
  // but preserve search state when viewing product or seller details
  useEffect(() => {
    const isDetailView = location.pathname.startsWith('/product/') || location.pathname.startsWith('/seller/');
    if (location.pathname !== '/' && location.pathname !== '/search' && !isDetailView) {
      setIsSearchOpen(false);
      setSearchQuery('');
    }
  }, [location.pathname]);

   useEffect(() => {
    if (!user || user.isLocalGuest) { setHasUnreadNotifications(false); return; }
    setHasUnreadNotifications(getNotifications().some(n => n.userId === user.uid && !n.read));
  }, [user, location.pathname]);

  const isNotificationsView = location.pathname === '/notifications';
  const isProductDetailView = location.pathname.startsWith('/product/');
  const isCreateView = location.pathname === '/create';
  const isCheckoutView = location.pathname === '/checkout';
  const isSearchView = location.pathname === '/search';
  const hideMobileNavs = isNotificationsView || isProductDetailView || isCreateView || isCheckoutView;

  if (authLoading) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }


  return (
    <div className="bg-zinc-950 min-h-screen text-zinc-100 flex flex-col md:flex-row">
      {/* Desktop Left Sidebar (Instagram-inspired) */}
      <aside className="hidden md:flex w-64 xl:w-72 bg-zinc-950 border-r border-zinc-900 h-screen fixed top-0 left-0 z-50 flex-col justify-between p-6">
        <div className="space-y-8">
          {/* Logo */}
          <div className="flex items-center space-x-2.5 px-2 py-2">
            <div className="w-9 h-9 bg-white rounded-xl p-0.5 shadow-lg shadow-purple-900/25 overflow-hidden flex items-center justify-center shrink-0">
              <img
                src="/assets/aistudio/Glossy_Purple_Shopping_Bag_Logo_07f0d43a.png"
                alt="SHOPCONN logo"
                className="w-full h-full object-contain"
              />
            </div>
            <h1 className="text-xl sm:text-2xl font-logo font-extrabold text-white tracking-wide">SHOPCONN</h1>
          </div>

          {/* Desktop App Search inside sidebar */}
          <div className="px-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500 w-4 h-4" />
              <input
                type="text"
                placeholder="Search..."
                value={searchQuery}
                onClick={() => {
                  if (location.pathname !== '/search') {
                    navigate('/search');
                  }
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (location.pathname !== '/search') {
                    navigate('/search');
                  }
                }}
                className="w-full pl-9 pr-8 py-2 bg-zinc-900 text-white rounded-xl border border-zinc-800 shadow-sm focus:ring-2 focus:ring-purple-500 group-hover:border-zinc-700 transition-all outline-none placeholder:text-zinc-500 text-xs"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white text-xs font-bold px-1"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1">
            {desktopNavItems.map((item) => {
              const active = item.isActive;
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  className={cn(
                    "w-full flex items-center space-x-4 px-4 py-3 rounded-2xl transition-all duration-200 group text-left cursor-pointer",
                    active 
                      ? "bg-zinc-900 text-purple-400 font-black border-l-4 border-purple-500 pl-3 shadow-lg shadow-black/50" 
                      : "text-zinc-400 hover:text-white hover:bg-zinc-900/40 hover:shadow-md hover:shadow-black/20"
                  )}
                >
                  <item.icon className={cn(
                    "w-5 h-5 transition-transform group-hover:scale-105", 
                    active ? "text-purple-400" : "text-zinc-400",
                    item.label === 'Light Theme' && "text-amber-500 animate-pulse"
                  )} />
                  <span className="text-sm font-bold tracking-wide">{item.label}</span>
                  {item.badge && (
                    <span className="ml-auto w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:pl-64 xl:pl-72 min-h-screen">
        {/* Mobile View Top Header (Hidden on md and on dedicated /search view) */}
        {!hideMobileNavs && !isSearchView && (
          <div className="md:hidden">
            <Header 
              isSearchOpen={isSearchOpen} 
              onSearchToggle={() => {
                if (isSearchOpen) {
                  setSearchQuery('');
                }
                setIsSearchOpen(!isSearchOpen);
              }}
              searchQuery={searchQuery}
              setSearchQuery={setSearchQuery}
              hasUnreadNotifications={hasUnreadNotifications}
              theme={theme}
              toggleTheme={toggleTheme}
            />
          </div>
        )}
        
        {/* Route container */}
        <main className={cn(
          "flex-1 bg-zinc-950 w-full",
          hideMobileNavs || isSearchOpen ? "" : "pb-24 md:pb-8"
        )}>
          <Routes>
            <Route path="/" element={<Feed searchQuery={searchQuery} isSearchOpen={isSearchOpen} />} />
            <Route path="/shops" element={<ShopsPage />} />
            <Route path="/search" element={<SearchPage searchQuery={searchQuery} setSearchQuery={setSearchQuery} />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/order-confirmation/:orderId" element={<OrderConfirmationPage />} />
            <Route path="/create" element={user ? <UploadProduct /> : <Navigate to="/profile" />} />
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/seller/:sellerId" element={<SellerProfile />} />
            <Route path="/product/:productId" element={<ProductDetail />} />
          </Routes>
        </main>
      </div>

      <CartDrawer />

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

      {/* Mobile-only Bottom Navbar (Hidden on md) */}
      {!hideMobileNavs && !isSearchOpen && (
        <div className="md:hidden">
          <Navbar 
            isSearchOpen={isSearchOpen}
            onSearchClick={() => {
              navigate('/search');
            }}
            onHomeClick={() => {
              setIsSearchOpen(false);
              setSearchQuery('');
              navigate('/');
            }}
          />
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Router>
          <AppContent />
        </Router>
      </CartProvider>
    </AuthProvider>
  );
}
