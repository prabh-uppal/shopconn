import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import {
  User,
  Settings,
  ShoppingBag,
  Bookmark,
  Package,
  Trash2,
  Loader2,
  Store,
  AlertTriangle,
  LogOut,
  Plus,
  Check,
} from 'lucide-react';
import { useLinkedAccountsQuery } from '../api/hooks';
import { cn, formatCurrency } from '../lib/utils';
import { SettingsPanel } from './SettingsPanel';
import { BrandMark } from './BrandMark';
import {
  getProfile,
  upsertProfile,
  getFollows,
  getOrders,
  getWishlist,
  setWishlist,
  getProducts,
} from '../lib/store';

const Profile: React.FC = () => {
  const {
    user,
    profile: backendProfile,
    shops: ownedShops,
    isAuthenticated,
    logout,
    signInAnonymouslyUser,
    authError,
    setAuthError,
    signInWithEmail,
    signUpWithEmail,
    switchAccount,
    openAuthModal,
  } = useAuth();
  const navigate = useNavigate();
  const linkedAccountsQuery = useLinkedAccountsQuery();
  const [switchingUserId, setSwitchingUserId] = useState<string | null>(null);

  const [savedCount, setSavedCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [purchasesCount, setPurchasesCount] = useState(0);
  const [showSettings, setShowSettings] = useState(false);
  const [wishlistItems, setWishlistItems] = useState<any[]>([]);

  const [authMode, setAuthMode] = useState<'options' | 'email-signin' | 'email-signup'>('options');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [registerRole, setRegisterRole] = useState<'buyer' | 'seller'>('buyer');
  const [localAuthError, setLocalAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!user || user.isLocalGuest) return;
    if (!getProfile(user.uid)) {
      upsertProfile({
        uid: user.uid,
        displayName: user.displayName,
        email: user.email,
        photoURL: user.photoURL,
        role: 'buyer',
      });
    }
    setFollowingCount(getFollows().filter((f) => f.followerId === user.uid).length);
    setPurchasesCount(getOrders().filter((o) => o.buyerId === user.uid).length);
    const wishlistIds = getWishlist(user.uid);
    const allProducts = getProducts();
    const items = wishlistIds.map((id) => allProducts.find((p) => p.id === id)).filter(Boolean);
    setWishlistItems(items);
    setSavedCount(items.length);
  }, [user]);

  const handleRemoveSaved = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    if (!user) return;
    const ids = getWishlist(user.uid).filter((id) => id !== productId);
    setWishlist(user.uid, ids);
    setWishlistItems((prev) => prev.filter((i: any) => i.id !== productId));
    setSavedCount((prev) => prev - 1);
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setLocalAuthError('Please fill in all fields');
      return;
    }
    setIsSubmitting(true);
    setLocalAuthError(null);
    setAuthError(null);
    try {
      await signInWithEmail(email, password);
    } catch (err: any) {
      setLocalAuthError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !displayName) {
      setLocalAuthError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setLocalAuthError('Password must be at least 6 characters');
      return;
    }
    setIsSubmitting(true);
    setLocalAuthError(null);
    setAuthError(null);
    try {
      await signUpWithEmail(email, password, displayName, registerRole);
    } catch (err: any) {
      setLocalAuthError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-dvh flex flex-col items-center justify-center p-6 bg-canvas">
        <div className="bg-surface p-8 rounded-3xl shadow-modal border border-line-subtle text-center max-w-md w-full">
          <BrandMark size="lg" className="mx-auto mb-5" />
          <h2 className="text-2xl font-extrabold text-ink tracking-tight mb-1.5">Join SHOPCONN</h2>
          <p className="text-ink-secondary text-sm mb-6 leading-relaxed">
            Connect with independent shops and discover curated drops.
          </p>

          {authMode === 'options' && (
            <div className="space-y-3">
              <button
                onClick={() => setAuthMode('email-signin')}
                className="w-full bg-cta hover:bg-cta-hover text-cta-fg py-3.5 px-6 rounded-full font-semibold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] shadow-card cursor-pointer active:scale-[0.98]"
              >
                Sign in with email
              </button>
              <button
                onClick={() => setAuthMode('email-signup')}
                className="w-full bg-accent hover:bg-accent-hover text-accent-fg py-3.5 px-6 rounded-full font-semibold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] shadow-accent cursor-pointer active:scale-[0.98]"
              >
                Create account
              </button>
              <button
                onClick={signInAnonymouslyUser}
                className="w-full bg-subtle hover:bg-muted border border-line-subtle text-ink-secondary hover:text-ink py-3 px-6 rounded-full font-semibold text-xs transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
              >
                Continue as guest
              </button>
            </div>
          )}

          {authMode === 'email-signin' && (
            <form onSubmit={handleEmailSignIn} className="space-y-4 text-left">
              <h3 className="text-lg font-bold text-ink text-center mb-1">Sign in</h3>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Email or username
                </label>
                <input
                  type="text"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com or @username"
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  required
                />
              </div>
              {localAuthError && (
                <div className="p-3 bg-danger-soft border border-danger-border text-danger-text text-xs rounded-xl font-medium">
                  {localAuthError}
                </div>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-cta hover:bg-cta-hover text-cta-fg py-3.5 px-6 rounded-full font-semibold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Signing in…
                  </>
                ) : (
                  'Sign in'
                )}
              </button>
              <div className="flex flex-col gap-2 pt-1 text-center text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('email-signup');
                    setLocalAuthError(null);
                  }}
                  className="text-accent-text hover:underline font-semibold cursor-pointer"
                >
                  Need an account? Register
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('options');
                    setLocalAuthError(null);
                  }}
                  className="text-ink-muted hover:text-ink font-medium cursor-pointer"
                >
                  ← Back
                </button>
              </div>
            </form>
          )}

          {authMode === 'email-signup' && (
            <form onSubmit={handleEmailSignUp} className="space-y-4 text-left">
              <h3 className="text-lg font-bold text-ink text-center mb-1">Create account</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRegisterRole('buyer')}
                  className={cn(
                    'flex items-center gap-2 p-3 rounded-xl border text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                    registerRole === 'buyer'
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-line bg-canvas text-ink-secondary hover:border-line-strong',
                  )}
                >
                  <ShoppingBag className="w-4 h-4 text-accent-text shrink-0" />
                  <span className="text-xs font-semibold">Shopper</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRegisterRole('seller')}
                  className={cn(
                    'flex items-center gap-2 p-3 rounded-xl border text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                    registerRole === 'seller'
                      ? 'border-accent bg-accent-soft text-ink'
                      : 'border-line bg-canvas text-ink-secondary hover:border-line-strong',
                  )}
                >
                  <Store className="w-4 h-4 text-accent-text shrink-0" />
                  <span className="text-xs font-semibold">Shop owner</span>
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Full name
                </label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Ananya Sharma"
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 6 characters"
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  minLength={6}
                  required
                />
              </div>
              {localAuthError && (
                <div className="p-3 bg-danger-soft border border-danger-border text-danger-text text-xs rounded-xl font-medium">
                  {localAuthError}
                </div>
              )}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-accent hover:bg-accent-hover text-accent-fg py-3.5 px-6 rounded-full font-semibold text-sm transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Registering…
                  </>
                ) : (
                  'Create account'
                )}
              </button>
              <div className="flex flex-col gap-2 pt-1 text-center text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('email-signin');
                    setLocalAuthError(null);
                  }}
                  className="text-accent-text hover:underline font-semibold cursor-pointer"
                >
                  Already have an account? Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('options');
                    setLocalAuthError(null);
                  }}
                  className="text-ink-muted hover:text-ink font-medium cursor-pointer"
                >
                  ← Back
                </button>
              </div>
            </form>
          )}

          {authError && (
            <div className="mt-6 p-4 bg-warning-soft border border-warning-border rounded-2xl text-left text-xs">
              <div className="flex items-start gap-2.5 text-warning-text">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <p className="text-ink-secondary text-xs">{authError}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  const profile = getProfile(user.uid);
  const stats = [
    { label: 'Saved', value: savedCount.toString(), onClick: () => {} },
    { label: 'Following', value: followingCount.toString(), onClick: () => {} },
    { label: 'Orders', value: purchasesCount.toString(), onClick: () => navigate('/orders') },
  ];

  return (
    <div className="max-w-2xl mx-auto bg-canvas min-h-dvh pb-24 text-ink">
      <header className="bg-surface px-6 pt-10 pb-7 rounded-b-3xl shadow-card border-b border-line-subtle">
        <div className="flex items-start justify-between gap-4 mb-7">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-line ring-2 ring-accent/15 flex items-center justify-center bg-subtle shrink-0">
              {user.photoURL ? (
                <img
                  src={user.photoURL}
                  alt={user.displayName || 'User'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <User className="w-9 h-9 text-ink-muted" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xl sm:text-2xl font-extrabold text-ink truncate">
                  {user.displayName}
                </h2>
                {user.role === 'seller' && (
                  <span className="px-2.5 py-0.5 rounded-full bg-accent-soft border border-accent-border text-accent-text text-[10px] font-bold">
                    Shop owner
                  </span>
                )}
              </div>
              {backendProfile?.username && (
                <p className="text-accent-text text-xs font-semibold">@{backendProfile.username}</p>
              )}
              <p className="text-ink-muted text-xs mt-0.5 truncate">{user.email}</p>
              {backendProfile?.bio && (
                <p className="text-ink-secondary text-xs mt-1.5 max-w-md leading-relaxed">
                  {backendProfile.bio}
                </p>
              )}
              {backendProfile?.interests && backendProfile.interests.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {backendProfile.interests.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-0.5 rounded-full bg-subtle text-ink-secondary text-[10px] font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => setShowSettings(true)}
              className="p-2.5 bg-subtle hover:bg-muted rounded-full text-ink-secondary hover:text-ink transition-colors cursor-pointer"
              title="Settings"
              aria-label="Open settings"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              onClick={() => void logout()}
              className="p-2.5 bg-subtle hover:bg-danger-soft hover:text-danger-text rounded-full text-ink-secondary transition-colors cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {stats.map((stat) => (
            <button
              key={stat.label}
              onClick={stat.onClick}
              className="bg-canvas hover:bg-subtle border border-line-subtle hover:border-line active:scale-[0.98] transition-[transform,background-color,border-color,color,opacity,box-shadow] rounded-2xl p-3.5 text-center cursor-pointer flex flex-col items-center justify-center"
            >
              <p className="text-xl font-extrabold text-ink tabular-nums">{stat.value}</p>
              <p className="text-[11px] font-medium text-ink-muted mt-0.5">{stat.label}</p>
            </button>
          ))}
        </div>
      </header>

      {ownedShops.length > 0 && (
        <div className="px-5 pt-6 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">Your shops</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ownedShops.map((shop) => (
              <button
                key={shop.id}
                onClick={() => navigate(`/seller/${user.uid}`)}
                className="flex items-center gap-3 p-4 rounded-2xl bg-surface border border-line-subtle hover:border-line shadow-card text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer"
              >
                <div className="p-2.5 rounded-xl bg-accent-soft text-accent-text shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-ink truncate">{shop.name}</p>
                  <p className="text-xs text-ink-muted truncate">{shop.category}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Multi-Account Switcher */}
      <div className="px-5 pt-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-ink-muted">
            Accounts on this device
          </h3>
          <button
            type="button"
            onClick={() => openAuthModal('Add another account to switch quickly.', 'signin')}
            className="inline-flex items-center gap-1 text-xs font-semibold text-accent-text hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add account</span>
          </button>
        </div>

        {linkedAccountsQuery.data && linkedAccountsQuery.data.length > 0 && (
          <div className="space-y-2">
            {linkedAccountsQuery.data.map((acc) => (
              <button
                key={acc.sessionId}
                type="button"
                disabled={acc.isCurrent || switchingUserId === acc.userId}
                onClick={async () => {
                  setSwitchingUserId(acc.userId);
                  try {
                    await switchAccount(acc.userId);
                  } finally {
                    setSwitchingUserId(null);
                  }
                }}
                className={cn(
                  'w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] shadow-card',
                  acc.isCurrent
                    ? 'bg-accent-soft/60 border-accent-border cursor-default'
                    : 'bg-surface border-line-subtle hover:border-line cursor-pointer',
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-subtle overflow-hidden flex items-center justify-center shrink-0">
                    {acc.avatarUrl ? (
                      <img src={acc.avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-ink-muted" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-ink truncate">{acc.displayName}</p>
                    <p className="text-[11px] text-ink-muted truncate">
                      {acc.username ? `@${acc.username}` : acc.email} · {acc.role}
                    </p>
                  </div>
                </div>
                {acc.isCurrent ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-accent-text bg-accent-soft px-2.5 py-1 rounded-full border border-accent-border shrink-0">
                    <Check className="w-3 h-3" />
                    Active
                  </span>
                ) : switchingUserId === acc.userId ? (
                  <Loader2 className="w-4 h-4 animate-spin text-accent-text shrink-0" />
                ) : (
                  <span className="text-xs font-semibold text-accent-text shrink-0">Switch</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {(!profile || profile.role === 'buyer') && (
        <div className="px-5 pt-6">
          <div className="bg-gradient-to-br from-hero-from via-surface to-hero-to border border-line-subtle rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-card">
            <div className="flex gap-3.5 items-center">
              <div className="p-3 bg-accent-soft rounded-2xl text-accent-text flex-shrink-0 border border-accent-border/60">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-ink">Become a seller</h4>
                <p className="text-ink-secondary text-xs mt-0.5 max-w-[280px]">
                  Turn your account into a storefront and start listing drops.
                </p>
              </div>
            </div>
            <button
              onClick={() => navigate(`/seller/${user.uid}`)}
              className="px-5 py-2.5 bg-cta hover:bg-cta-hover text-cta-fg transition-[transform,background-color,border-color,color,opacity,box-shadow] text-xs font-semibold rounded-full whitespace-nowrap cursor-pointer shadow-sm"
            >
              Set up shop
            </button>
          </div>
        </div>
      )}

      <div className="p-5">
        <div className="flex items-center gap-3 mb-5 mt-3">
          <div className="p-2.5 bg-surface border border-line-subtle rounded-xl text-accent-text shadow-card">
            <Bookmark className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-ink">Saved items</h3>
            <p className="text-xs text-ink-muted">Items bookmarked for later</p>
          </div>
        </div>

        {wishlistItems.length > 0 ? (
          <div className="grid grid-cols-2 gap-3.5">
            {wishlistItems.map((item: any) => (
              <article
                key={item.id}
                onClick={() => navigate(`/product/${item.id}`)}
                className="bg-surface rounded-2xl border border-line-subtle hover:border-line overflow-hidden group shadow-card shadow-card-hover transition-[transform,background-color,border-color,color,opacity,box-shadow] flex flex-col h-full relative cursor-pointer"
              >
                <button
                  onClick={(e) => handleRemoveSaved(e, item.id)}
                  aria-label="Remove saved item"
                  className="absolute top-2.5 right-2.5 z-10 p-2 rounded-full bg-scrim text-scrim-fg hover:bg-danger transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
                <div className="aspect-square bg-subtle overflow-hidden flex items-center justify-center">
                  {item.imageUrls?.[0] ? (
                    <img
                      src={item.imageUrls[0]}
                      alt={item.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <Package className="w-10 h-10 text-ink-muted" />
                  )}
                </div>
                <div className="p-3.5 flex flex-col justify-between flex-1 gap-2">
                  <div>
                    <span className="text-[10px] font-semibold text-accent-text">
                      {item.category}
                    </span>
                    <h4 className="text-sm font-bold text-ink leading-snug line-clamp-1 mt-0.5">
                      {item.title}
                    </h4>
                    <p className="text-sm font-extrabold text-ink mt-1 tabular-nums">
                      {formatCurrency(item.price)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/product/${item.id}`);
                    }}
                    className="w-full mt-1 bg-cta hover:bg-cta-hover text-cta-fg py-2 rounded-full font-semibold text-xs transition-colors flex items-center justify-center cursor-pointer"
                  >
                    View item
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="text-center py-16 px-6 bg-surface rounded-3xl border border-line-subtle shadow-card">
            <Bookmark className="w-10 h-10 text-ink-muted mx-auto mb-3" />
            <h4 className="text-sm font-bold text-ink">Your wishlist is empty</h4>
            <p className="text-xs text-ink-muted mt-1 max-w-[220px] mx-auto leading-relaxed">
              Bookmark items while browsing to find them here anytime.
            </p>
          </div>
        )}
      </div>

      <SettingsPanel isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  );
};

export default Profile;
