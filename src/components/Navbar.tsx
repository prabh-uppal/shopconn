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
  LogIn,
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
  const { user, profile, isAuthenticated, openAuthModal } = useAuth();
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
      isActive: user && isAuthenticated ? location.pathname === `/seller/${user.uid}` : false,
      onClick: () => {
        if (!isAuthenticated || !user) {
          openAuthModal('Sign in or register to open and manage your shop.', 'signup');
          return;
        }
        navigate(`/seller/${user.uid}`);
      },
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

          <div className="pt-4 border-t border-zinc-900">
            {isAuthenticated && user ? (
              <button
                onClick={() => navigate('/profile')}
                className="w-full flex items-center gap-3 p-2.5 rounded-2xl bg-zinc-900/70 hover:bg-zinc-900 border border-zinc-800/80 transition-all text-left cursor-pointer"
              >
                <div className="w-9 h-9 rounded-xl bg-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                  {user.photoURL ? (
                    <img src={user.photoURL} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <User className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white truncate">{user.displayName}</p>
                  <p className="text-[11px] text-purple-400 truncate">
                    {profile?.username ? `@${profile.username}` : user.role}
                  </p>
                </div>
              </button>
            ) : (
              <div className="p-3 rounded-2xl bg-zinc-900/70 border border-zinc-800 space-y-2.5">
                <p className="text-[11px] text-zinc-400 leading-relaxed">
                  Browsing as <span className="text-white font-bold">Guest</span>. Sign in to like,
                  comment &amp; open shops.
                </p>
                <button
                  onClick={() => openAuthModal('Sign in to unlock likes, comments & shops.', 'signin')}
                  className="w-full py-2 px-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In / Join</span>
                </button>
              </div>
            )}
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
