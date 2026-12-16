import React, { useState } from 'react';
import { useAtom, useAtomValue } from 'jotai';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, Lock, ShoppingBag, Store, User, X } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';
import { cn } from '../lib/utils';
import { authModalModeAtom, authModalOpenAtom, authPromptReasonAtom } from '../store';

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
          className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          onClick={closeAuthModal}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-[32px] p-6 sm:p-8 shadow-2xl text-zinc-100"
          >
            <button
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign in dialog"
              className="absolute top-5 right-5 p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-white rounded-2xl p-1.5 shadow-lg flex items-center justify-center mx-auto mb-3 overflow-hidden">
                <img
                  src="/assets/aistudio/Glossy_Purple_Shopping_Bag_Logo_07f0d43a.png"
                  alt="SHOPCONN"
                  className="w-full h-full object-contain"
                />
              </div>
              <h2 className="text-xl font-black text-white tracking-tight">
                {mode === 'signin' ? 'Welcome back to SHOPCONN' : 'Create your SHOPCONN account'}
              </h2>
              {promptReason ? (
                <div className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-purple-500/10 border border-purple-500/25 text-purple-300 text-xs font-medium">
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>{promptReason}</span>
                </div>
              ) : (
                <p className="text-xs text-zinc-400 mt-1.5">
                  Sign in to like, comment, follow creators, and open your shop.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 bg-zinc-950 rounded-2xl border border-zinc-800 mb-5">
              <button
                type="button"
                onClick={() => resetForm('signin')}
                className={cn(
                  'py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer',
                  mode === 'signin'
                    ? 'bg-purple-600 text-white shadow'
                    : 'text-zinc-400 hover:text-white',
                )}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => resetForm('signup')}
                className={cn(
                  'py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer',
                  mode === 'signup'
                    ? 'bg-purple-600 text-white shadow'
                    : 'text-zinc-400 hover:text-white',
                )}
              >
                Register
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <>
                  <div>
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                      Account Type
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRole('buyer')}
                        className={cn(
                          'flex items-center gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer',
                          role === 'buyer'
                            ? 'border-purple-500 bg-purple-500/10 text-white'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700',
                        )}
                      >
                        <ShoppingBag className="w-4 h-4 text-purple-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Shopper</p>
                          <p className="text-[10px] text-zinc-400">Explore & buy</p>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => setRole('seller')}
                        className={cn(
                          'flex items-center gap-2 p-3 rounded-xl border text-left transition-all cursor-pointer',
                          role === 'seller'
                            ? 'border-purple-500 bg-purple-500/10 text-white'
                            : 'border-zinc-800 bg-zinc-950 text-zinc-400 hover:border-zinc-700',
                        )}
                      >
                        <Store className="w-4 h-4 text-purple-400 shrink-0" />
                        <div>
                          <p className="text-xs font-bold">Shop Owner</p>
                          <p className="text-[10px] text-zinc-400">Open a shop</p>
                        </div>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder="Alex Rivera"
                        className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-10 pr-4 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors"
                        required
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                  {mode === 'signin' ? 'Email or Username' : 'Email'}
                </label>
                <input
                  type={mode === 'signin' ? 'text' : 'email'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={
                    mode === 'signin' ? 'you@example.com or @username' : 'you@example.com'
                  }
                  className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-4 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : '••••••••'}
                    minLength={mode === 'signup' ? 6 : undefined}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-xl pl-4 pr-11 py-3 text-sm text-white focus:border-purple-500 outline-none transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 cursor-pointer"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/25 text-red-400 text-xs rounded-xl">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full bg-purple-600 hover:bg-purple-700 text-white py-3.5 px-6 rounded-2xl font-black text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    {mode === 'signin' ? 'Signing In...' : 'Creating Account...'}
                  </>
                ) : mode === 'signin' ? (
                  'Sign In'
                ) : (
                  'Create Account & Continue'
                )}
              </button>
            </form>

            <div className="mt-4 pt-4 border-t border-zinc-800/80 flex flex-col items-center gap-2">
              <p className="text-[11px] text-zinc-500">
                Your session stays signed in automatically until you log out.
              </p>
              <button
                type="button"
                onClick={signInAnonymouslyUser}
                className="text-xs font-semibold text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                Continue browsing as Guest (limited actions)
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
