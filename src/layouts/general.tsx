 import {Navigate, Outlet, Route, Routes, useLocation, useNavigate} from "react-router-dom"
import { cn } from "../lib/utils";
import ShopsPage from "../components/ShopsPage";
import SearchPage from "../components/SearchPage";
import { CheckoutPage } from "../components/CheckoutPage";
import { OrderConfirmationPage } from "../components/OrderConfirmationPage";
import UploadProduct from "../components/UploadProduct";
import { NotificationsPage } from "../components/NotificationsPage";
import Profile from "../components/Profile";
import SellerProfile from "../components/SellerProfile";
import ProductDetail from "../components/ProductDetail";
import Feed from "../components/Feed";
import OrdersPage from "../components/OrdersPage";
import OrdersPage from "../components/OrdersPage";
import { useEffect, useState } from "react";
import { useCart } from "../lib/CartContext";
import { useScrollSystem } from "../components/ScrollSystem";
import { getNotifications } from "../lib/store";
import { useAuth } from "../lib/AuthContext";
 
 
 
 
 const  GlobalLayout = ({ children }: { children: React.ReactNode }) => {



      const [isSearchOpen, setIsSearchOpen] = useState(false);
  const location = useLocation();
  const { user, logout, loading: authLoading } = useAuth();
  const { cartCount, setIsCartOpen } = useCart();
  const [searchQuery, setSearchQuery] = useState('');
  const [hasUnreadNotifications, setHasUnreadNotifications] = useState(false);
  
  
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

    return(


<div className="flex-1 flex flex-col md:pl-64 xl:pl-72 min-h-screen">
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

    )

 }



 export default GlobalLayout;