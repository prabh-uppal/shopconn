import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  AtSign,
  Check,
  CheckCircle2,
  Loader2,
  MapPin,
  ShoppingBag,
  Sparkles,
  Store,
  User,
} from 'lucide-react';
import { useCheckUsernameQuery } from '../api/hooks';
import { useAuth } from '../lib/AuthContext';
import { cn } from '../lib/utils';

const INTEREST_OPTIONS = [
  "Men's Fashion",
  "Women's Fashion",
  'Streetwear',
  'Crafts & Handmade',
  'Electronics',
  'Home Decor',
  'Beauty & Skincare',
  'Vintage',
  'Books & Stationery',
  'Sneakers',
  'Jewelry',
  'Minimalist Living',
];

const SHOP_CATEGORIES = [
  'Fashion & Apparel',
  'Crafts & Handmade',
  'Electronics & Gadgets',
  'Home Decor',
  'Beauty & Wellness',
  'Books & Stationery',
  'General Store',
];

const AVATAR_PRESETS = [
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=240&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=240&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=240&auto=format&fit=crop',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=240&auto=format&fit=crop',
];

export const OnboardingModal: React.FC = () => {
  const { authUser, profile, needsOnboarding, completeOnboarding } = useAuth();

  const [step, setStep] = useState<number>(1);
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer');
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [bio, setBio] = useState('');
  const [location, setLocation] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [openShopNow, setOpenShopNow] = useState(true);
  const [shopName, setShopName] = useState('');
  const [shopCategory, setShopCategory] = useState(SHOP_CATEGORIES[0]);
  const [shopDescription, setShopDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authUser || !profile) return;
    setRole(authUser.role === 'seller' ? 'seller' : 'buyer');
    setDisplayName(profile.displayName || '');
    const suggestedHandle = (profile.username || profile.displayName || '')
      .toLowerCase()
      .replace(/[^a-z0-9_.]/g, '')
      .slice(0, 20);
    setUsername(suggestedHandle);
    setBio(profile.bio || '');
    setAvatarUrl(profile.avatarUrl || '');
    setInterests(profile.interests || []);
  }, [authUser, profile]);

  const sanitizedUsername = username.trim().toLowerCase().replace(/[^a-z0-9_.]/g, '');
  const usernameCheck = useCheckUsernameQuery(sanitizedUsername, needsOnboarding);

  if (!needsOnboarding || !authUser) return null;

  const totalSteps = role === 'seller' ? 4 : 3;

  const toggleInterest = (tag: string) => {
    setInterests((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleNext = () => {
    setError(null);
    if (step === 2) {
      if (displayName.trim().length < 2) {
        setError('Display name must be at least 2 characters.');
        return;
      }
      if (sanitizedUsername.length < 3) {
        setError('Username must be at least 3 characters (letters, numbers, _ or .).');
        return;
      }
      if (usernameCheck.data && !usernameCheck.data.available) {
        setError('That username is already taken. Please choose another.');
        return;
      }
    }
    setStep((prev) => Math.min(totalSteps, prev + 1));
  };

  const handleFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (role === 'seller' && openShopNow && shopName.trim().length < 2) {
      setError('Please enter your shop name (or toggle off opening a shop right now).');
      return;
    }

    setSubmitting(true);
    try {
      await completeOnboarding({
        role,
        displayName: displayName.trim(),
        username: sanitizedUsername,
        bio: bio.trim(),
        avatarUrl: avatarUrl.trim(),
        location: location.trim() || undefined,
        interests,
        shop:
          role === 'seller' && openShopNow
            ? {
                name: shopName.trim(),
                category: shopCategory,
                description: shopDescription.trim(),
              }
            : undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to finish onboarding.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-[110] bg-black/90 backdrop-blur-lg flex items-center justify-center p-4 overflow-y-auto"
      >
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          className="w-full max-w-lg bg-zinc-900 border border-zinc-800 rounded-[32px] p-6 sm:p-8 shadow-2xl text-zinc-100 my-8"
        >
          {/* Progress header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2 text-xs font-bold text-purple-400 uppercase tracking-widest">
              <Sparkles className="w-4 h-4" />
              <span>
                Step {step} of {totalSteps}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalSteps }).map((_, index) => (
                <div
                  key={index}
                  className={cn(
                    'h-1.5 rounded-full transition-all',
                    index + 1 <= step ? 'w-6 bg-purple-500' : 'w-3 bg-zinc-800',
                  )}
                />
              ))}
            </div>
          </div>

          <form onSubmit={handleFinish}>
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-black text-white">How will you use SHOPCONN?</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Pick your primary role—you can always open a shop later from your profile.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={cn(
                      'flex items-start gap-4 p-4 rounded-2xl border text-left transition-all cursor-pointer',
                      role === 'buyer'
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700',
                    )}
                  >
                    <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400 shrink-0">
                      <ShoppingBag className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-white">Shopper & Explorer</h3>
                        {role === 'buyer' && <CheckCircle2 className="w-5 h-5 text-purple-400" />}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        Like and comment on creator posts, follow independent shops, save wishlists,
                        and buy drops directly from your feed.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('seller')}
                    className={cn(
                      'flex items-start gap-4 p-4 rounded-2xl border text-left transition-all cursor-pointer',
                      role === 'seller'
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-zinc-800 bg-zinc-950 hover:border-zinc-700',
                    )}
                  >
                    <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400 shrink-0">
                      <Store className="w-6 h-6" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-black text-white">Creator & Shop Owner</h3>
                        {role === 'seller' && <CheckCircle2 className="w-5 h-5 text-purple-400" />}
                      </div>
                      <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                        Open your own storefront, publish Instagram-style shoppable posts & reels,
                        manage inventory, and fulfill customer orders.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-black text-white">Set up your profile</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Choose a unique @username and personalize how others see you.
                  </p>
                </div>

                {/* Avatar picker */}
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-zinc-950 border border-zinc-800 overflow-hidden flex items-center justify-center shrink-0">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-7 h-7 text-zinc-600" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider">
                      Quick Avatar
                    </p>
                    <div className="flex items-center gap-2">
                      {AVATAR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAvatarUrl(preset)}
                          className={cn(
                            'w-9 h-9 rounded-xl overflow-hidden border-2 transition-all cursor-pointer',
                            avatarUrl === preset
                              ? 'border-purple-500 scale-105'
                              : 'border-zinc-800 opacity-75 hover:opacity-100',
                          )}
                        >
                          <img src={preset} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Display Name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-purple-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <AtSign className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={username}
                      onChange={(e) =>
                        setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))
                      }
                      placeholder="yourhandle"
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-24 py-2.5 text-sm text-white focus:border-purple-500 outline-none"
                      required
                    />
                    {sanitizedUsername.length >= 3 && (
                      <span
                        className={cn(
                          'absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold',
                          usernameCheck.isFetching
                            ? 'text-zinc-500'
                            : usernameCheck.data?.available === false
                              ? 'text-red-400'
                              : 'text-emerald-400',
                        )}
                      >
                        {usernameCheck.isFetching
                          ? 'Checking...'
                          : usernameCheck.data?.available === false
                            ? 'Taken'
                            : 'Available'}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                    Bio (optional)
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={2}
                    maxLength={300}
                    placeholder="Tell the community what you love or make..."
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-purple-500 outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                    City / Location (optional)
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Mumbai, New York, London..."
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:border-purple-500 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-black text-white">Personalize your feed</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Pick topics you like so we can surface the best shops and drops for you.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {INTEREST_OPTIONS.map((tag) => {
                    const selected = interests.includes(tag);
                    return (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => toggleInterest(tag)}
                        className={cn(
                          'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold border transition-all cursor-pointer',
                          selected
                            ? 'bg-purple-600 border-purple-500 text-white'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-700 hover:text-white',
                        )}
                      >
                        {selected && <Check className="w-3.5 h-3.5" />}
                        <span>{tag}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {step === 4 && role === 'seller' && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-black text-white">Launch your first shop</h2>
                  <p className="text-xs text-zinc-400 mt-1">
                    Set up your storefront under your ownership so you can start posting products.
                  </p>
                </div>

                <label className="flex items-center justify-between p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 cursor-pointer">
                  <span className="text-xs font-bold text-white">Open my shop right now</span>
                  <input
                    type="checkbox"
                    checked={openShopNow}
                    onChange={(e) => setOpenShopNow(e.target.checked)}
                    className="accent-purple-600 w-4 h-4"
                  />
                </label>

                {openShopNow && (
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                        Shop Name
                      </label>
                      <input
                        type="text"
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="Studio Kintsugi"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-purple-500 outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                        Primary Category
                      </label>
                      <select
                        value={shopCategory}
                        onChange={(e) => setShopCategory(e.target.value)}
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-purple-500 outline-none"
                      >
                        {SHOP_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                        Shop Story (optional)
                      </label>
                      <textarea
                        value={shopDescription}
                        onChange={(e) => setShopDescription(e.target.value)}
                        rows={2}
                        placeholder="Small-batch handmade ceramics and everyday objects..."
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-2.5 text-sm text-white focus:border-purple-500 outline-none resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs rounded-xl">
                {error}
              </div>
            )}

            <div className="mt-6 flex items-center justify-between gap-3">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep((prev) => Math.max(1, prev - 1));
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-200 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </button>
              ) : (
                <div />
              )}

              {step < totalSteps ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-1.5 px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-xs font-black uppercase tracking-wider text-white transition-colors cursor-pointer"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-purple-600 hover:bg-purple-700 text-xs font-black uppercase tracking-wider text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Finish Setup
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
