import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Loader2, LogOut, Mail, RefreshCw } from 'lucide-react';
import { useAuth } from '../lib/AuthContext';

export const EmailVerificationModal: React.FC = () => {
  const { authUser, needsEmailVerification, verifyEmailCode, resendVerificationCode, logout } =
    useAuth();

  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((prev) => Math.max(0, prev - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  if (!needsEmailVerification || !authUser) return null;

  const code = digits.join('');

  const handleDigitChange = (index: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      const next = [...digits];
      next[index] = '';
      setDigits(next);
      return;
    }

    if (clean.length > 1) {
      const pasted = clean.slice(0, 6).split('');
      const next = ['', '', '', '', '', ''];
      pasted.forEach((char, i) => {
        next[i] = char;
      });
      setDigits(next);
      const focusIdx = Math.min(5, pasted.length - 1);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    if (index < 5) inputRefs.current[index + 1]?.focus();
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);

    if (code.length !== 6) {
      setError('Please enter all 6 digits from your verification email.');
      return;
    }

    setSubmitting(true);
    try {
      await verifyEmailCode(code);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setError(null);
    setStatusMessage(null);
    setResending(true);
    try {
      const res = await resendVerificationCode();
      setCooldown(60);
      setStatusMessage(
        `A fresh 6-digit code was sent to ${authUser.email} (valid for ${res.expiresInMinutes} mins).`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend code.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="fixed inset-0 z-[105] bg-backdrop backdrop-blur-md flex items-center justify-center p-4"
      >
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Email verification"
          initial={{ opacity: 0, y: 16, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
          className="w-full max-w-md bg-elevated border border-line rounded-3xl p-6 sm:p-8 shadow-modal text-ink text-center"
        >
          <div className="w-14 h-14 rounded-2xl bg-accent-soft border border-accent-border text-accent-text flex items-center justify-center mx-auto mb-4">
            <Mail className="w-7 h-7" />
          </div>

          <h2 className="text-2xl font-extrabold text-ink tracking-tight">Verify your email</h2>
          <p className="text-xs text-ink-secondary mt-2 leading-relaxed">
            We sent a 6-digit verification code to{' '}
            <span className="text-ink font-bold">{authUser.email}</span>.
          </p>

          <form onSubmit={handleVerify} className="mt-6 space-y-5">
            <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? 'one-time-code' : 'off'}
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  className="w-full aspect-square bg-canvas border border-line focus:border-accent focus:ring-2 focus:ring-accent/20 rounded-xl text-center text-xl font-extrabold text-ink outline-none transition-[transform,background-color,border-color,color,opacity,box-shadow] tabular-nums"
                />
              ))}
            </div>

            {error && (
              <div role="alert" aria-live="polite" className="p-3 bg-danger-soft border border-danger-border text-danger-text text-xs rounded-xl text-left font-medium">
                {error}
              </div>
            )}

            {statusMessage && (
              <div role="status" aria-live="polite" className="p-3 bg-success-soft border border-success-border text-success-text text-xs rounded-xl text-left flex items-center gap-2 font-medium">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{statusMessage}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || code.length !== 6}
              className="w-full bg-accent hover:bg-accent-hover text-accent-fg py-3.5 px-6 rounded-full font-semibold text-sm shadow-accent transition-[transform,background-color,border-color,color,opacity,box-shadow] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Verifying…
                </>
              ) : (
                'Verify code'
              )}
            </button>
          </form>

          <div className="mt-5 pt-4 border-t border-line-subtle flex items-center justify-between text-xs">
            <button
              type="button"
              onClick={handleResend}
              disabled={cooldown > 0 || resending}
              className="inline-flex items-center gap-1.5 text-accent-text hover:underline font-semibold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
              <span>{cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'}</span>
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 text-ink-secondary hover:text-ink font-medium cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Use different email</span>
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};
