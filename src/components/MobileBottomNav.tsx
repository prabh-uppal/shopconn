import React from 'react';
import { Home, Package, PlusSquare, Store, User } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { cn } from '../lib/utils';

export const MobileBottomNav: React.FC = () => {
  const { user, isAuthenticated, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const items = [
    {
      label: 'Home',
      icon: Home,
      isActive: location.pathname === '/',
      onClick: () => navigate('/'),
    },
    {
      label: 'Shops',
      icon: Store,
      isActive: location.pathname === '/shops',
      onClick: () => navigate('/shops'),
    },
    {
      label: 'Orders',
      icon: Package,
      isActive: location.pathname === '/orders',
      onClick: () => navigate('/orders'),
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
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface/95 backdrop-blur-md border-t border-line-subtle pb-safe"
    >
      <div className="grid grid-cols-5 max-w-2xl mx-auto">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              aria-current={item.isActive ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-2 min-h-[54px] text-[10px] font-semibold transition-colors cursor-pointer active:scale-95',
                item.isActive ? 'text-accent-text' : 'text-ink-muted hover:text-ink',
              )}
            >
              <span
                className={cn(
                  'px-3 py-1 rounded-full transition-colors',
                  item.isActive ? 'bg-accent-soft' : '',
                )}
              >
                <Icon className={cn('w-[19px] h-[19px]', item.isActive && 'stroke-[2.3]')} />
              </span>
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
