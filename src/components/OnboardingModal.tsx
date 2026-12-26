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
        className="fixed inset-0 z-[110] bg-backdrop backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Account onboarding"
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
          className="w-full max-w-lg max-h-[90dvh] overflow-y-auto overscroll-contain bg-elevated border border-line rounded-3xl p-6 sm:p-8 shadow-modal text-ink my-8"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-accent-text">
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
                    'h-1.5 rounded-full transition-[transform,background-color,border-color,color,opacity,box-shadow]',
                    index + 1 <= step ? 'w-6 bg-accent' : 'w-3 bg-muted',
                  )}
                />
              ))}
            </div>
          </div>

          <form onSubmit={handleFinish}>
            {step === 1 && (
              <div className="space-y-5">
                <div>
                  <h2 className="text-2xl font-extrabold text-ink tracking-tight">
                    How will you use SHOPCONN?
                  </h2>
                  <p className="text-xs text-ink-muted mt-1">
                    Pick your primary role—you can always open a shop later from your profile.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('buyer')}
                    className={cn(
                      'flex items-start gap-4 p-4 rounded-2xl border text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                      role === 'buyer'
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-canvas hover:border-line-strong',
                    )}
                  >
                    <div className="p-3 rounded-xl bg-accent-soft text-accent-text shrink-0 border border-accent-border/60">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-ink">Shopper &amp; explorer</h3>
                        {role === 'buyer' && <CheckCircle2 className="w-5 h-5 text-accent-text" />}
                      </div>
                      <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                        Like and comment on creator posts, follow independent shops, save wishlists,
                        and buy drops directly from your feed.
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setRole('seller')}
                    className={cn(
                      'flex items-start gap-4 p-4 rounded-2xl border text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                      role === 'seller'
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-canvas hover:border-line-strong',
                    )}
                  >
                    <div className="p-3 rounded-xl bg-accent-soft text-accent-text shrink-0 border border-accent-border/60">
                      <Store className="w-5 h-5" />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <h3 className="text-sm font-bold text-ink">Creator &amp; shop owner</h3>
                        {role === 'seller' && <CheckCircle2 className="w-5 h-5 text-accent-text" />}
                      </div>
                      <p className="text-xs text-ink-secondary mt-1 leading-relaxed">
                        Open your storefront, publish shoppable posts &amp; reels, manage inventory,
                        and fulfill customer orders.
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-ink tracking-tight">
                    Set up your profile
                  </h2>
                  <p className="text-xs text-ink-muted mt-1">
                    Choose a unique @username and personalize how others see you.
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-subtle border border-line overflow-hidden flex items-center justify-center shrink-0">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-7 h-7 text-ink-muted" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <p className="text-xs font-semibold text-ink-secondary">Quick avatar</p>
                    <div className="flex items-center gap-2">
                      {AVATAR_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setAvatarUrl(preset)}
                          className={cn(
                            'w-9 h-9 rounded-full overflow-hidden border-2 transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                            avatarUrl === preset
                              ? 'border-accent scale-105'
                              : 'border-line opacity-75 hover:opacity-100',
                          )}
                        >
                          <img src={preset} alt="" className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Display name
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your name"
                    className="w-full bg-canvas border border-line rounded-xl px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <AtSign className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      name="username"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={username}
                      onChange={(e) =>
                        setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''))
                      }
                      placeholder="yourhandle"
                      className="w-full bg-canvas border border-line rounded-xl pl-10 pr-24 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none"
                      required
                    />
                    {sanitizedUsername.length >= 3 && (
                      <span
                        className={cn(
                          'absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold',
                          usernameCheck.isFetching
                            ? 'text-ink-muted'
                            : usernameCheck.data?.available === false
                              ? 'text-danger-text'
                              : 'text-success-text',
                        )}
                      >
                        {usernameCheck.isFetching
                          ? 'Checking…'
                          : usernameCheck.data?.available === false
                            ? 'Taken'
                            : 'Available'}
                      </span>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    Bio (optional)
                  </label>
                  <textarea
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    rows={2}
                    maxLength={300}
                    placeholder="Tell the community what you love or make…"
                    className="w-full bg-canvas border border-line rounded-xl px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                    City / Location (optional)
                  </label>
                  <div className="relative">
                    <MapPin className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Mumbai, Bengaluru, Delhi…"
                      className="w-full bg-canvas border border-line rounded-xl pl-10 pr-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none"
                    />
                  </div>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <div>
                  <h2 className="text-2xl font-extrabold text-ink tracking-tight">
                    Personalize your feed
                  </h2>
                  <p className="text-xs text-ink-muted mt-1">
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
                          'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                          selected
                            ? 'bg-cta border-cta text-cta-fg'
                            : 'bg-canvas border-line text-ink-secondary hover:border-line-strong hover:text-ink',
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
                  <h2 className="text-2xl font-extrabold text-ink tracking-tight">
                    Launch your first shop
                  </h2>
                  <p className="text-xs text-ink-muted mt-1">
                    Set up your storefront now so you can start listing products right away.
                  </p>
                </div>

                <label className="flex items-center justify-between p-3.5 rounded-2xl bg-canvas border border-line cursor-pointer">
                  <span className="text-xs font-semibold text-ink">Open my shop right now</span>
                  <input
                    type="checkbox"
                    checked={openShopNow}
                    onChange={(e) => setOpenShopNow(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4"
                  />
                </label>

                {openShopNow && (
                  <div className="space-y-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        Shop name
                      </label>
                      <input
                        type="text"
                        value={shopName}
                        onChange={(e) => setShopName(e.target.value)}
                        placeholder="Studio Kintsugi"
                        className="w-full bg-canvas border border-line rounded-xl px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        Primary category
                      </label>
                      <select
                        value={shopCategory}
                        onChange={(e) => setShopCategory(e.target.value)}
                        className="w-full bg-canvas border border-line rounded-xl px-4 py-2.5 text-sm text-ink focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none"
                      >
                        {SHOP_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                        Shop story (optional)
                      </label>
                      <textarea
                        value={shopDescription}
                        onChange={(e) => setShopDescription(e.target.value)}
                        rows={2}
                        placeholder="Small-batch handmade ceramics and everyday objects…"
                        className="w-full bg-canvas border border-line rounded-xl px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && (
              <div className="mt-4 p-3 bg-danger-soft border border-danger-border text-danger-text text-xs rounded-xl font-medium">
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
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-subtle hover:bg-muted text-xs font-semibold text-ink transition-colors cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-full bg-cta hover:bg-cta-hover text-xs font-semibold text-cta-fg transition-colors cursor-pointer"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-accent hover:bg-accent-hover text-xs font-semibold text-accent-fg shadow-accent transition-colors cursor-pointer disabled:opacity-50"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Saving…
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Finish setup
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
