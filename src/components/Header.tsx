import { Bell, Moon, Search, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';

const Header: React.FC<{
  onSearchToggle: () => void;
  isSearchOpen: boolean;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  hasUnreadNotifications: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}> = ({
  onSearchToggle,
  isSearchOpen,
  searchQuery,
  setSearchQuery,
  hasUnreadNotifications,
  theme,
  toggleTheme,
}) => (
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
            <h1 className="text-xl sm:text-2xl font-logo font-extrabold text-white tracking-wide">
              SHOPCONN
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl bg-zinc-900 text-zinc-400 hover:text-white transition-all border border-purple-900/20 hover:border-purple-500/30 flex items-center justify-center cursor-pointer"
              title={
                theme === 'dark'
                  ? 'Switch to Light Mode'
                  : 'Switch to Dark Mode'
              }
            >
              {theme === 'dark' ? (
                <Sun className="w-5 h-5 text-amber-500 animate-pulse" />
              ) : (
                <Moon className="w-5 h-5 text-purple-400" />
              )}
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

export default Header;
