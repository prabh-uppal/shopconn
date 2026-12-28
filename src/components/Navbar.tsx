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
  PlusSquare,
  X,
} from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { useLocation, useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { useCart } from '../lib/CartContext';
import Header from './Header';
import { BrandMark } from './BrandMark';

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
  const location = useLocation();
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
      onClick: () => navigate('/search'),
    },
    {
      label: 'Orders',
      icon: Package,
      isActive: location.pathname === '/orders',
      onClick: () => navigate('/orders'),
    },
    {
      label: 'Bag',
      icon: ShoppingBag,
      isActive: false,
      onClick: () => setIsCartOpen(true),
      count: cartCount > 0 ? cartCount : undefined,
    },
    {
      label: 'Notifications',
      icon: Bell,
      isActive: location.pathname === '/notifications',
      onClick: () => navigate('/notifications'),
      dot: hasUnreadNotifications,
    },
    {
      label: 'My Shop',
      icon: PlusSquare,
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
  ];

  return (
    <div>
      {/* Desktop Left Sidebar — clean social-commerce navigation */}
      <aside className="hidden md:flex w-64 xl:w-72 bg-surface border-r border-line-subtle h-dvh fixed top-0 left-0 z-50 flex-col justify-between p-5">
        <div className="space-y-6">
          {/* Logo */}
          <button
            type="button"
            onClick={() => {
              setIsSearchOpen(false);
              setSearchQuery('');
              navigate('/');
            }}
            className="flex items-center gap-2.5 px-2 py-1.5 cursor-pointer group"
          >
            <BrandMark size="md" className="transition-transform duration-200 group-hover:scale-105" />
            <div className="text-left leading-none">
              <span translate="no" className="block text-xl font-logo font-extrabold text-ink tracking-tight">
                SHOPCONN
              </span>
              <span className="block text-[10px] font-medium text-ink-muted tracking-wide mt-0.5">
                Social Marketplace
              </span>
            </div>
          </button>

          {/* Sidebar Search */}
          <div className="px-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-muted w-4 h-4 pointer-events-none" />
              <input
                type="text"
                name="sidebar-search"
                aria-label="Search products and shops"
                autoComplete="off"
                enterKeyHint="search"
                placeholder="Search products, shops…"
                value={searchQuery}
                onClick={() => {
                  if (location.pathname !== '/search') navigate('/search');
                }}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (location.pathname !== '/search') navigate('/search');
                }}
                className="w-full pl-9 pr-8 py-2.5 bg-subtle text-ink rounded-full border border-transparent focus:bg-surface focus:border-line-strong focus:ring-2 focus:ring-accent/15 transition-[transform,background-color,border-color,color,opacity,box-shadow] outline-none placeholder:text-ink-muted text-xs font-medium"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink p-0.5 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-1" aria-label="Main navigation">
            {desktopNavItems.map((item) => {
              const active = item.isActive;
              return (
                <button
                  key={item.label}
                  onClick={item.onClick}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl transition-[transform,background-color,border-color,color,opacity,box-shadow] duration-150 group text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
                    active
                      ? 'bg-accent-soft text-accent-text font-semibold'
                      : 'text-ink-secondary hover:text-ink hover:bg-subtle font-medium',
                  )}
                >
                  <item.icon
                    className={cn(
                      'w-[19px] h-[19px] transition-transform duration-150 group-hover:scale-105 shrink-0',
                      active ? 'text-accent-text stroke-[2.3]' : 'text-ink-secondary stroke-[1.9]',
                    )}
                  />
                  <span className="text-sm tracking-[-0.01em]">{item.label}</span>
                  {item.count !== undefined && (
                    <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-accent text-accent-fg text-[11px] font-bold flex items-center justify-center tabular-nums">
                      {item.count}
                    </span>
                  )}
                  {item.dot && (
                    <span className="ml-auto w-2 h-2 bg-accent rounded-full" aria-label="Unread notifications" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Controls */}
        <div className="pt-4 border-t border-line-subtle space-y-3">
          <button
            type="button"
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-ink-secondary hover:text-ink hover:bg-subtle transition-colors cursor-pointer text-xs font-medium"
          >
            <span className="flex items-center gap-2.5">
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-warning-text" />
              ) : (
                <Moon className="w-4 h-4 text-ink-secondary" />
              )}
              <span>{theme === 'dark' ? 'Light appearance' : 'Dark appearance'}</span>
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-muted px-1.5 py-0.5 rounded bg-subtle">
              {theme}
            </span>
          </button>

          {isAuthenticated && user ? (
            <button
              onClick={() => navigate('/profile')}
              className="w-full flex items-center gap-3 p-2.5 rounded-xl bg-subtle hover:bg-muted border border-line-subtle transition-colors text-left cursor-pointer"
            >
              <div className="w-9 h-9 rounded-full bg-surface border border-line overflow-hidden flex items-center justify-center shrink-0">
                {user.photoURL ? (
                  <img src={user.photoURL} alt={user.displayName || 'Profile'} className="w-full h-full object-cover" />
                ) : (
                  <User className="w-4 h-4 text-ink-muted" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold text-ink truncate">{user.displayName}</p>
                <p className="text-[11px] text-ink-muted truncate">
                  {profile?.username ? `@${profile.username}` : user.role}
                </p>
              </div>
            </button>
          ) : (
            <div className="p-3.5 rounded-2xl bg-subtle border border-line-subtle space-y-2.5">
              <p className="text-[11px] text-ink-secondary leading-relaxed">
                Browsing as <span className="text-ink font-semibold">Guest</span>. Sign in to save,
                like &amp; open your shop.
              </p>
              <button
                onClick={() => openAuthModal('Sign in to unlock likes, comments & shops.', 'signin')}
                className="w-full py-2.5 px-3 rounded-xl bg-cta hover:bg-cta-hover text-cta-fg text-xs font-semibold flex items-center justify-center gap-1.5 transition-[transform,background-color,border-color,color,opacity,box-shadow] active:scale-[0.98] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign in / Join</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {!hideMobileNavs && !isSearchView && (
        <div className="md:hidden">
          <Header
            isSearchOpen={isSearchOpen}
            onSearchToggle={() => {
              if (isSearchOpen) setSearchQuery('');
              setIsSearchOpen(!isSearchOpen);
            }}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            hasUnreadNotifications={hasUnreadNotifications}
            cartCount={cartCount}
            onOpenCart={() => setIsCartOpen(true)}
            theme={theme}
            toggleTheme={toggleTheme}
          />
        </div>
      )}
    </div>
  );
};

export default Navbar;
