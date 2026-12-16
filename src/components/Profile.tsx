import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Settings, ShoppingBag, Bookmark, Package, Trash2, Loader2, Store, AlertTriangle, LogOut, Plus, Check } from 'lucide-react';
import { useLinkedAccountsQuery } from '../api/hooks';
import { cn, formatCurrency } from '../lib/utils';
import { SettingsPanel } from './SettingsPanel';
import { getProfile, upsertProfile, getFollows, getOrders, getWishlist, setWishlist, getProducts, UserProfile } from '../lib/store';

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
    // Ensure profile exists
    if (!getProfile(user.uid)) {
      upsertProfile({ uid: user.uid, displayName: user.displayName, email: user.email, photoURL: user.photoURL, role: 'buyer' });
    }
    const follows = getFollows().filter(f => f.followerId === user.uid);
    setFollowingCount(follows.length);
    const orders = getOrders().filter(o => o.buyerId === user.uid);
    setPurchasesCount(orders.length);
    const wishlistIds = getWishlist(user.uid);
    const allProducts = getProducts();
    const items = wishlistIds.map(id => allProducts.find(p => p.id === id)).filter(Boolean);
    setWishlistItems(items);
    setSavedCount(items.length);
  }, [user]);

  const handleRemoveSaved = (e: React.MouseEvent, productId: string) => {
    e.stopPropagation();
    if (!user) return;
    const ids = getWishlist(user.uid).filter(id => id !== productId);
    setWishlist(user.uid, ids);
    setWishlistItems(prev => prev.filter((i: any) => i.id !== productId));
    setSavedCount(prev => prev - 1);
  };

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) { setLocalAuthError('Please fill in all fields'); return; }
    setIsSubmitting(true); setLocalAuthError(null); setAuthError(null);
    try { await signInWithEmail(email, password); } catch (err: any) { setLocalAuthError(err.message); } finally { setIsSubmitting(false); }
  };

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password || !displayName) { setLocalAuthError('Please fill in all fields'); return; }
    if (password.length < 6) { setLocalAuthError('Password must be at least 6 characters'); return; }
    setIsSubmitting(true); setLocalAuthError(null); setAuthError(null);
    try { await signUpWithEmail(email, password, displayName, registerRole); } catch (err: any) { setLocalAuthError(err.message); } finally { setIsSubmitting(false); }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-zinc-950 animate-fade-in">
        <div className="bg-zinc-900 p-8 rounded-[40px] shadow-2xl border border-zinc-800 text-center max-w-md w-full">
          <div className="w-16 h-16 bg-white rounded-3xl p-1.5 shadow-lg flex items-center justify-center mx-auto mb-5 overflow-hidden">
            <img src="/assets/aistudio/Glossy_Purple_Shopping_Bag_Logo_07f0d43a.png" alt="SHOPCONN logo" className="w-full h-full object-contain" />
          </div>
          <h2 className="text-2xl font-black text-white tracking-tight mb-2">Join SHOPCONN</h2>
          <p className="text-zinc-400 text-sm mb-6 leading-relaxed">Connect with local businesses and discover unique products.</p>

          {authMode === 'options' && (
            <div className="space-y-3.5">
              <button onClick={() => setAuthMode('email-signin')} className="w-full bg-purple-600 text-white py-4 px-6 rounded-2xl font-black text-sm tracking-wide uppercase transition-all shadow-lg hover:bg-purple-700 cursor-pointer">Sign In with Email</button>
              <button onClick={() => setAuthMode('email-signup')} className="w-full bg-zinc-850 hover:bg-zinc-800 border border-zinc-700 text-white py-3.5 px-6 rounded-2xl font-black text-xs tracking-wide uppercase transition-all cursor-pointer">Create Account</button>
              <button onClick={signInAnonymouslyUser} className="w-full bg-zinc-900/50 hover:bg-zinc-850 border border-zinc-850 text-zinc-400 py-3 px-6 rounded-2xl font-bold text-xs tracking-wide uppercase transition-all cursor-pointer">Continue as Guest</button>
            </div>
          )}

          {authMode === 'email-signin' && (
            <form onSubmit={handleEmailSignIn} className="space-y-4 text-left">
              <h3 className="text-lg font-bold text-white text-center mb-1">Sign In</h3>
              <div><label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Email or Username</label><input type="text" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com or @username" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors" required /></div>
              <div><label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors" required /></div>
              {localAuthError && <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-xl">{localAuthError}</div>}
              <button type="submit" disabled={isSubmitting} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3.5 px-6 rounded-2xl font-black text-sm uppercase transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">{isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" />Signing In...</> : 'Sign In'}</button>
              <div className="flex flex-col gap-2.5 pt-2 text-center text-xs">
                <button type="button" onClick={() => { setAuthMode('email-signup'); setLocalAuthError(null); }} className="text-purple-400 hover:text-purple-300 font-bold">Need an account? Register</button>
                <button type="button" onClick={() => { setAuthMode('options'); setLocalAuthError(null); }} className="text-zinc-500 hover:text-zinc-400 font-medium">← Back</button>
              </div>
            </form>
          )}

          {authMode === 'email-signup' && (
            <form onSubmit={handleEmailSignUp} className="space-y-4 text-left">
              <h3 className="text-lg font-bold text-white text-center mb-1">Create Account</h3>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setRegisterRole('buyer')}
                  className={cn(
                    'flex items-center gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer',
                    registerRole === 'buyer'
                      ? 'border-purple-500 bg-purple-500/10 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400',
                  )}
                >
                  <ShoppingBag className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className="text-xs font-bold">Shopper</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRegisterRole('seller')}
                  className={cn(
                    'flex items-center gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer',
                    registerRole === 'seller'
                      ? 'border-purple-500 bg-purple-500/10 text-white'
                      : 'border-zinc-800 bg-zinc-950 text-zinc-400',
                  )}
                >
                  <Store className="w-4 h-4 text-purple-400 shrink-0" />
                  <span className="text-xs font-bold">Shop Owner</span>
                </button>
              </div>
              <div><label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Full Name</label><input type="text" value={displayName} onChange={e => setDisplayName(e.target.value)} placeholder="John Doe" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors" required /></div>
              <div><label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors" required /></div>
              <div><label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="At least 6 characters" className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors" minLength={6} required /></div>
              {localAuthError && <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-500 text-xs rounded-xl">{localAuthError}</div>}
              <button type="submit" disabled={isSubmitting} className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3.5 px-6 rounded-2xl font-black text-sm uppercase transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50">{isSubmitting ? <><Loader2 className="w-4 h-4 animate-spin" />Registering...</> : 'Create Account'}</button>
              <div className="flex flex-col gap-2.5 pt-2 text-center text-xs">
                <button type="button" onClick={() => { setAuthMode('email-signin'); setLocalAuthError(null); }} className="text-purple-400 hover:text-purple-300 font-bold">Already have an account? Sign In</button>
                <button type="button" onClick={() => { setAuthMode('options'); setLocalAuthError(null); }} className="text-zinc-500 hover:text-zinc-400 font-medium">← Back</button>
              </div>
            </form>
          )}

          {authError && (
            <div className="mt-6 p-4 bg-amber-500/10 border border-amber-500/20 rounded-3xl text-left text-xs">
              <div className="flex items-start gap-2.5 text-amber-400"><AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" /><p className="text-zinc-400 text-[11px]">{authError}</p></div>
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
    { label: 'Purchases', value: purchasesCount.toString(), onClick: () => navigate('/orders') },
  ];

  return (
    <div className="max-w-2xl mx-auto bg-zinc-950 min-h-screen pb-24 text-zinc-100">
      <header className="bg-zinc-900 px-6 pt-12 pb-8 rounded-b-[40px] shadow-xl border-b border-zinc-800">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center space-x-4">
            <div className="w-20 h-20 rounded-[30px] overflow-hidden border-4 border-zinc-800 ring-2 ring-zinc-900 flex items-center justify-center bg-zinc-800">
              {user.photoURL ? <img src={user.photoURL} alt="" className="w-full h-full object-cover" /> : <User className="w-10 h-10 text-zinc-500" />}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-2xl font-black text-white">{user.displayName}</h2>
                {user.role === 'seller' && (
                  <span className="px-2 py-0.5 rounded-full bg-purple-500/15 border border-purple-500/30 text-purple-300 text-[10px] font-black uppercase tracking-wider">
                    Shop Owner
                  </span>
                )}
              </div>
              {backendProfile?.username && (
                <p className="text-purple-400 text-xs font-bold">@{backendProfile.username}</p>
              )}
              <p className="text-zinc-500 text-sm">{user.email}</p>
              {backendProfile?.bio && (
                <p className="text-zinc-300 text-xs mt-1.5 max-w-md">{backendProfile.bio}</p>
              )}
              {backendProfile?.interests && backendProfile.interests.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {backendProfile.interests.map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 text-[10px] font-semibold"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => setShowSettings(true)} className="p-3 bg-zinc-800 hover:bg-zinc-700 hover:text-white rounded-2xl text-zinc-300 transition-colors cursor-pointer" title="Settings"><Settings className="w-5 h-5" /></button>
            <button onClick={() => void logout()} className="p-3 bg-zinc-800 hover:bg-red-500/20 hover:text-red-400 rounded-2xl text-zinc-300 transition-colors cursor-pointer" title="Sign Out"><LogOut className="w-5 h-5" /></button>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          {stats.map(stat => (
            <button key={stat.label} onClick={stat.onClick} className="bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 hover:border-purple-500/30 active:scale-95 transition-all rounded-2xl p-4 text-center cursor-pointer flex flex-col items-center justify-center focus:outline-none">
              <p className="text-xl font-bold text-white">{stat.value}</p>
              <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">{stat.label}</p>
            </button>
          ))}
        </div>
      </header>

      {ownedShops.length > 0 && (
        <div className="px-6 pt-6 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">Your Shops</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {ownedShops.map((shop) => (
              <button
                key={shop.id}
                onClick={() => navigate(`/seller/${user.uid}`)}
                className="flex items-center gap-3 p-4 rounded-2xl bg-zinc-900 border border-zinc-800 hover:border-purple-500/40 text-left transition-all cursor-pointer"
              >
                <div className="p-2.5 rounded-xl bg-purple-500/15 text-purple-400 shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-white truncate">{shop.name}</p>
                  <p className="text-xs text-zinc-400 truncate">{shop.category}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Instagram-style Multi-Account Switcher on this Device */}
      <div className="px-6 pt-6 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-black uppercase tracking-widest text-zinc-400">
            Accounts on This Device
          </h3>
          <button
            type="button"
            onClick={() => openAuthModal('Add another account to switch quickly.', 'signin')}
            className="inline-flex items-center gap-1 text-xs font-bold text-purple-400 hover:text-purple-300 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Account</span>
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
                  'w-full flex items-center justify-between gap-3 p-3.5 rounded-2xl border text-left transition-all',
                  acc.isCurrent
                    ? 'bg-purple-500/10 border-purple-500/30 cursor-default'
                    : 'bg-zinc-900 border-zinc-800 hover:border-purple-500/40 cursor-pointer',
                )}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                    {acc.avatarUrl ? (
                      <img src={acc.avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-zinc-400" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white truncate">{acc.displayName}</p>
                    <p className="text-[11px] text-zinc-400 truncate">
                      {acc.username ? `@${acc.username}` : acc.email} • {acc.role}
                    </p>
                  </div>
                </div>
                {acc.isCurrent ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-purple-300 bg-purple-500/20 px-2.5 py-1 rounded-full shrink-0">
                    <Check className="w-3 h-3" />
                    Active
                  </span>
                ) : switchingUserId === acc.userId ? (
                  <Loader2 className="w-4 h-4 animate-spin text-purple-400 shrink-0" />
                ) : (
                  <span className="text-[11px] font-bold text-purple-400 shrink-0">Switch</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {(!profile || profile.role === 'buyer') && (
        <div className="px-6 pt-6">
          <div className="bg-gradient-to-r from-purple-500/10 to-indigo-500/10 border border-purple-500/15 rounded-3xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative overflow-hidden shadow-xl">
            <div className="flex gap-4 items-center">
              <div className="p-3 bg-purple-900/20 rounded-2xl text-purple-400 flex-shrink-0 border border-purple-500/10"><Store className="w-6 h-6 animate-pulse" /></div>
              <div>
                <h4 className="text-sm font-black text-white leading-snug">Become a Seller</h4>
                <p className="text-zinc-500 text-xs mt-0.5 max-w-[280px]">Turn your account into a storefront and start listing items!</p>
              </div>
            </div>
            <button onClick={() => navigate(`/seller/${user.uid}`)} className="px-4 py-2.5 bg-white text-black hover:bg-zinc-200 transition-all text-xs font-bold rounded-xl uppercase tracking-wider whitespace-nowrap cursor-pointer shadow-md">Set Up Shop</button>
          </div>
        </div>
      )}

      <div className="p-6">
        <div className="flex items-center gap-4 mb-6 mt-4">
          <div className="p-2.5 bg-zinc-900 border border-zinc-800 rounded-xl text-purple-400"><Bookmark className="w-5 h-5 fill-purple-400/20" /></div>
          <div><h3 className="text-xl font-black text-white">Your Saved Items</h3><p className="text-xs text-zinc-500 mt-1">Items you marked to view later</p></div>
        </div>

        {wishlistItems.length > 0 ? (
          <div className="grid grid-cols-2 gap-4">
            {wishlistItems.map((item: any) => (
              <div key={item.id} className="bg-zinc-900 rounded-2xl border border-zinc-800 overflow-hidden group hover:border-purple-500/30 transition-all flex flex-col h-full relative cursor-default">
                <button onClick={e => handleRemoveSaved(e, item.id)} className="absolute top-2.5 right-2.5 z-10 p-2 rounded-xl bg-black/60 hover:bg-red-650 text-zinc-400 hover:text-red-400 border border-white/5 transition-all"><Trash2 className="w-4 h-4" /></button>
                <div className="aspect-square bg-zinc-950 overflow-hidden flex items-center justify-center">
                  {item.imageUrls?.[0] ? <img src={item.imageUrls[0]} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <Package className="w-12 h-12 text-zinc-700" />}
                </div>
                <div className="p-3.5 flex flex-col justify-between flex-1 gap-2">
                  <div>
                    <span className="text-[10px] font-black uppercase text-purple-400">{item.category}</span>
                    <h4 className="text-sm font-bold text-white leading-snug line-clamp-1 mt-0.5">{item.title}</h4>
                    <p className="text-sm font-black text-white mt-1">{formatCurrency(item.price)}</p>
                  </div>
                  <button type="button" onClick={() => navigate(`/product/${item.id}`)} className="w-full mt-2 bg-white text-black py-2 rounded-lg font-bold text-xs hover:bg-zinc-200 transition-colors flex items-center justify-center cursor-pointer shadow-md">Open</button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 px-6 bg-zinc-900 rounded-2xl border border-zinc-800">
            <Bookmark className="w-12 h-12 text-zinc-700 mx-auto mb-4" />
            <h4 className="text-sm font-bold text-white">Your wishlist is empty</h4>
            <p className="text-xs text-zinc-500 mt-1 max-w-[220px] mx-auto leading-relaxed">Save items from product pages to view them here.</p>
          </div>
        )}
      </div>

      <SettingsPanel isOpen={showSettings} onClose={() => setShowSettings(false)} />
    </div>
  );
};

export default Profile;
