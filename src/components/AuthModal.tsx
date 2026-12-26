import React, { useEffect, useState } from 'react';
import { useAtom, useAtomValue } from 'jotai';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, Lock, ShoppingBag, Store, User, X } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { cn } from '../lib/utils';
import { authModalModeAtom, authModalOpenAtom, authPromptReasonAtom } from '../store';
import { BrandMark } from './BrandMark';

export const AuthModal: React.FC = () => {
  const { signInWithEmail, signUpWithEmail, signInAnonymouslyUser, closeAuthModal } = useAuth();
  const isOpen = useAtomValue(authModalOpenAtom);
  const [mode, setMode] = useAtom(authModalModeAtom);
  const promptReason = useAtomValue(authPromptReasonAtom);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<'buyer' | 'seller'>('buyer');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAuthModal();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, closeAuthModal]);

  const resetForm = (nextMode: 'signin' | 'signup') => {
    setMode(nextMode);
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Please enter your email or username and password.');
      return;
    }

    if (mode === 'signup') {
      if (displayName.trim().length < 2) {
        setError('Please enter your name (at least 2 characters).');
        return;
      }
      if (password.length < 6) {
        setError('Password must be at least 6 characters.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await signInWithEmail(email.trim(), password);
      } else {
        await signUpWithEmail(email.trim(), password, displayName.trim(), role);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[100] bg-backdrop backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeAuthModal}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={mode === 'signin' ? 'Sign in to SHOPCONN' : 'Create SHOPCONN account'}
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md max-h-[90dvh] overflow-y-auto overscroll-contain bg-elevated border border-line rounded-3xl p-6 sm:p-8 shadow-modal text-ink"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign in dialog"
              className="absolute top-4 right-4 p-2 rounded-full bg-subtle hover:bg-muted text-ink-secondary hover:text-ink transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-6">
              <BrandMark size="lg" className="mx-auto mb-3.5" />
              <h2 className="text-xl font-extrabold text-ink tracking-tight">
                {mode === 'signin' ? 'Welcome back to SHOPCONN' : 'Create your SHOPCONN account'}
              </h2>
              {promptReason ? (
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-accent-soft border border-accent-border text-accent-text text-xs font-medium">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>{promptReason}</span>
                </div>
              ) : (
                <p className="text-xs text-ink-muted mt-1.5">
                  Sign in to like, comment, follow creators, and open your shop.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-1.5 p-1 bg-subtle rounded-full border border-line-subtle mb-5">
              <button
                type="button"
                onClick={() => resetForm('signin')}
                className={cn(
                  'py-2 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                  mode === 'signin'
                    ? 'bg-cta text-cta-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink',
                )}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => resetForm('signup')}
                className={cn(
                  'py-2 rounded-full text-xs font-semibold transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                  mode === 'signup'
                    ? 'bg-cta text-cta-fg shadow-sm'
                    : 'text-ink-secondary hover:text-ink',
                )}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      Account type
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRole('buyer')}
                        className={cn(
                          'flex items-center gap-2 p-3 rounded-xl border text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                          role === 'buyer'
                            ? 'border-accent bg-accent-soft text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong',
                        )}
                      >
                        <ShoppingBag className="w-4 h-4 text-accent-text shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Shopper</p>
                          <p className="text-[10px] text-ink-muted">Explore &amp; buy</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('seller')}
                        className={cn(
                          'flex items-center gap-2 p-3 rounded-xl border text-left transition-[transform,background-color,border-color,color,opacity,box-shadow] cursor-pointer',
                          role === 'seller'
                            ? 'border-accent bg-accent-soft text-ink'
                            : 'border-line bg-canvas text-ink-secondary hover:border-line-strong',
                        )}
                      >
                        <Store className="w-4 h-4 text-accent-text shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Shop owner</p>
                          <p className="text-[10px] text-ink-muted">Open a shop</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                      Full name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Meera Nair"
                        className="w-full bg-canvas border border-line rounded-xl pl-10 pr-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  {mode === 'signin' ? 'Email or username' : 'Email'}
                </label>
                <input
                  type={mode === 'signin' ? 'text' : 'email'}
                  name="identifier"
                  autoComplete={mode === 'signin' ? 'username' : 'email'}
                  autoCapitalize="none"
                  spellCheck={false}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    mode === 'signin' ? 'you@example.com or @username' : 'you@example.com'
                  }
                  className="w-full bg-canvas border border-line rounded-xl px-4 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink-secondary mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    name="password"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                    minLength={mode === 'signup' ? 6 : undefined}
                    className="w-full bg-canvas border border-line rounded-xl pl-4 pr-11 py-3 text-sm text-ink placeholder:text-ink-muted focus:border-line-strong focus:ring-2 focus:ring-accent/15 outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow]"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" aria-live="polite" className="p-3 bg-danger-soft border border-danger-border text-danger-text text-xs rounded-xl font-medium">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-accent hover:bg-accent-hover text-accent-fg py-3.5 px-6 rounded-full font-semibold text-sm shadow-accent transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === 'signin' ? 'Signing in…' : 'Creating account…'}
                  </>
                ) : mode === 'signin' ? (
                  'Sign in'
                ) : (
                  'Create account & continue'
                )}
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-line-subtle flex flex-col items-center gap-2">
              <p className="text-[11px] text-ink-muted">
                Stay signed in automatically until you log out.
              </p>
              <button
                type="button"
                onClick={signInAnonymouslyUser}
                className="text-xs font-semibold text-ink-secondary hover:text-ink transition-colors cursor-pointer"
              >
                Continue browsing as guest
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
