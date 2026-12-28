import { Bell, Moon, Search, ShoppingBag, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

const Header: React.FC<{
  onSearchToggle: () => void;
  isSearchOpen: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  hasUnreadNotifications: boolean;
  cartCount: number;
  onOpenCart: () => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}> = ({
  onSearchToggle,
  isSearchOpen,
  searchQuery,
  setSearchQuery,
  hasUnreadNotifications,
  cartCount,
  onOpenCart,
  theme,
  toggleTheme,
}) => (
  <header className="sticky top-0 z-30 bg-surface/92 backdrop-blur-md px-4 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] max-w-2xl mx-auto w-full border-b border-line-subtle">
    <div className="flex items-center justify-between gap-3">
      {!isSearchOpen ? (
        <>
          <Link to="/" className="flex items-center gap-2.5">
            <BrandMark size="sm" />
            <h1 translate="no" className="text-lg font-logo font-extrabold text-ink tracking-tight">SHOPCONN</h1>
          </Link>
          <div className="flex items-center gap-1.5">
            <button
              onClick={onSearchToggle}
              aria-label="Search"
              className="p-2 rounded-full bg-subtle text-ink-secondary hover:text-ink hover:bg-muted transition-colors flex items-center justify-center cursor-pointer"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
            <button
              onClick={toggleTheme}
              className="p-2 rounded-full bg-subtle text-ink-secondary hover:text-ink hover:bg-muted transition-colors flex items-center justify-center cursor-pointer"
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? (
                <Sun className="w-[18px] h-[18px] text-warning-text" />
              ) : (
                <Moon className="w-[18px] h-[18px]" />
              )}
            </button>
            <Link
              to="/notifications"
              className="p-2 rounded-full bg-subtle text-ink-secondary hover:text-ink hover:bg-muted transition-colors relative flex items-center justify-center"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-[18px] h-[18px]" />
              {hasUnreadNotifications && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-accent rounded-full ring-2 ring-surface" />
              )}
            </Link>
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={cartCount > 0 ? `Open bag (${cartCount} items)` : 'Open bag'}
              className="p-2 rounded-full bg-subtle text-ink-secondary hover:text-ink hover:bg-muted transition-colors relative flex items-center justify-center cursor-pointer"
              title="Shopping Bag"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-accent text-accent-fg text-[10px] font-bold flex items-center justify-center ring-2 ring-surface tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </>
      ) : (
        <div className="flex-1 flex items-center gap-2.5 animate-in fade-in duration-200">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted w-4 h-4 pointer-events-none" />
            <input
              autoFocus
              type="search"
              name="mobile-search"
              aria-label="Search products and shops"
              autoComplete="off"
              enterKeyHint="search"
              placeholder="Search products, shops…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-subtle text-ink rounded-full border border-line focus:bg-surface focus:border-line-strong focus:ring-2 focus:ring-accent/15 transition-[transform,background-color,border-color,color,opacity,box-shadow] outline-none placeholder:text-ink-muted text-sm"
            />
          </div>
          <button
            onClick={onSearchToggle}
            className="text-sm font-semibold text-ink-secondary hover:text-ink px-2 cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  </header>
);

export default Header;
