import React from 'react';
import {
  Search,
  Bell,
  Sun,
  Moon,
  Home,
  Store,
  Package,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useCart } from '../lib/CartContext';

interface NavbarProps {
  isSearchOpen: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  hasUnreadNotifications: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  setIsSearchOpen: (isOpen: boolean) => void;
  hideMobileNavs?: boolean;
  isSearchView?: boolean;
}

import Header from './Header';

const Navbar: React.FC<NavbarProps> = ({
  isSearchOpen,
  setIsSearchOpen,
  hideMobileNavs,
  isSearchView,
  searchQuery,
  setSearchQuery,
  hasUnreadNotifications,
  theme,
  toggleTheme,
}) => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const { cartCount, setIsCartOpen } = useCart();
  const desktopNavItems = [
    {
      label: 'Home',
      icon: Home,
      isActive: location.pathname === '/' && !isSearchOpen && !searchQuery,
      onClick: () => {
        setIsSearchOpen(false);
        setSearchQuery('');
        navigate('/');
      },
    },
    {
      label: 'Shops',
      icon: Store,
      isActive: location.pathname === '/shops',
      onClick: () => navigate('/shops'),
    },
    {
      label: 'Search',
      icon: Search,
      isActive: location.pathname === '/search',
      onClick: () => {
        navigate('/search');
      },
    },
    {
      label: 'Orders',
      icon: Package,
      isActive: location.pathname === '/orders',
      onClick: () => navigate('/orders'),
    },
    {
      label: 'Cart',
      icon: ShoppingBag,
      isActive: false,
      onClick: () => setIsCartOpen(true),
      badge: cartCount > 0,
    },
    {
      label: 'Notifications',
      icon: Bell,
      isActive: location.pathname === '/notifications',
      onClick: () => navigate('/notifications'),
      badge: hasUnreadNotifications,
    },
    {
      label: 'My Shop',
      icon: Store,
      isActive: user ? location.pathname === `/seller/${user.uid}` : false,
      onClick: () => navigate(user ? `/seller/${user.uid}` : '/profile'),
    },
    {
      label: 'Account',
      icon: User,
      isActive: location.pathname === '/profile',
      onClick: () => navigate('/profile'),
    },
    {
      label: theme === 'dark' ? 'Light Theme' : 'Dark Theme',
      icon: theme === 'dark' ? Sun : Moon,
      isActive: false,
      onClick: toggleTheme,
    },
  ];

  return (
    <div>
      <div>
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
              <h1 className="text-xl sm:text-2xl font-logo font-extrabold text-white tracking-wide">
                SHOPCONN
              </h1>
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
                      'w-full flex items-center space-x-4 px-4 py-3 rounded-2xl transition-all duration-200 group text-left cursor-pointer',
                      active
                        ? 'bg-zinc-900 text-purple-400 font-black border-l-4 border-purple-500 pl-3 shadow-lg shadow-black/50'
                        : 'text-zinc-400 hover:text-white hover:bg-zinc-900/40 hover:shadow-md hover:shadow-black/20'
                    )}
                  >
                    <item.icon
                      className={cn(
                        'w-5 h-5 transition-transform group-hover:scale-105',
                        active ? 'text-purple-400' : 'text-zinc-400',
                        item.label === 'Light Theme' &&
                          'text-amber-500 animate-pulse'
                      )}
                    />
                    <span className="text-sm font-bold tracking-wide">
                      {item.label}
                    </span>
                    {item.badge && (
                      <span className="ml-auto w-2 h-2 bg-red-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>
      </div>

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
    </div>
  );
};

export default Navbar;
