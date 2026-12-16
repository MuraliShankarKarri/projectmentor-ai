import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Lock, Mail, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { isFirebaseConfigured } from '../lib/firebase';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  reason?: string;
}

export function AuthModal({ isOpen, onClose, onSuccess, reason }: AuthModalProps) {
  const { signInWithGoogle, signInWithEmail, signUpWithEmail, sendPasswordReset } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const validateForm = (): string | null => {
    if (mode === 'signup' && name.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      return 'Please enter a valid email address.';
    }
    if (mode !== 'reset' && password.length < 6) {
      return 'Password must be at least 6 characters long.';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setResetSent(false);
    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'reset') {
        await sendPasswordReset(email);
        setResetSent(true);
        showToast(
          'success',
          'Password reset email sent',
          'Open the link from Firebase to set a new password.'
        );
        setPassword('');
        return;
      }
      if (mode === 'signin') {
        await signInWithEmail(email, password);
        showToast('success', 'Welcome back!', 'Signed in to AI Project Mentor.');
      } else {
        await signUpWithEmail(name, email, password);
        showToast('success', 'Account created', 'Your academic workspace is ready.');
      }
      onSuccess?.();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('success', 'Signed in with Google', 'Your cloud workspace is synced.');
      onSuccess?.();
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Google sign-in failed.';
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B1E4A]/60 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="relative w-full max-w-md rounded-xl border border-[#E5E3DA] bg-[#FFFFFF] p-6 shadow-sm">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="absolute top-4 right-4 rounded-md p-2 text-[#686979] hover:bg-[#EFEEE8] hover:text-[#1B1E4A]"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5 border-b border-[#E5E3DA] pb-4">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#D21319]">
            Workspace Authentication
          </span>
          <h2 id="auth-modal-title" className="font-display mt-1 text-lg font-bold text-[#1B1E4A]">
            {mode === 'signin'
              ? 'Sign in to AI Project Mentor'
              : mode === 'signup'
                ? 'Create Student Account'
                : 'Reset Your Password'}
          </h2>
          <p className="mt-1 text-xs text-[#686979]">
            {mode === 'reset'
              ? 'Enter your account email and we will send a secure Firebase link to set a new password.'
              : reason || 'Save capstone blueprints, sync roadmaps, and personalize AI guidance.'}
          </p>
        </div>

        {!isFirebaseConfigured && (
          <div className="mb-4 rounded-lg border border-[#E5E3DA] bg-[#EFEEE8] p-3 text-xs text-[#1B1E4A]">
            Firebase environment keys (<code className="font-mono">VITE_FIREBASE_*</code>) are not
            configured in <code className="font-mono">.env</code>. Add your project credentials to
            enable authentication and Firestore persistence.
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#D21319]/40 bg-[#D21319]/5 p-3 text-xs text-[#D21319]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {resetSent && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-[#1B1E4A]/30 bg-[#EFEEE8] p-3 text-xs text-[#1B1E4A]"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#1B1E4A]" />
            <span>Password reset email sent. Check your inbox and return here to sign in.</span>
          </div>
        )}

        {mode !== 'reset' && (
          <>
            <button
              type="button"
              onClick={handleGoogle}
              disabled={submitting}
              className="pm-btn-secondary flex w-full items-center justify-center gap-2.5 px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.49 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.91z"
                />
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.7 2.87c2.16-1.99 3.72-4.92 3.72-8.69z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c3.24 0 5.95-1.08 7.93-2.91l-3.7-2.87c-1.08.72-2.45 1.16-4.23 1.16-2.86 0-5.29-1.93-6.16-4.53L2.18 16.93C3.99 20.53 7.7 23 12 23z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E5E3DA]" />
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#686979]">or</span>
              <div className="h-px flex-1 bg-[#E5E3DA]" />
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
          {mode === 'signup' && (
            <div>
              <label htmlFor="auth-name" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
                Full Name
              </label>
              <div className="relative">
                <UserIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#686979]" />
                <input
                  id="auth-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] py-2.5 pr-3 pl-9 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="mb-1.5 block text-xs font-medium text-[#1B1E4A]">
              University / Personal Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#686979]" />
              <input
                id="auth-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="student@university.edu"
                className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] py-2.5 pr-3 pl-9 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
              />
            </div>
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#1B1E4A]">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                      setResetSent(false);
                      setPassword('');
                    }}
                    className="text-[11px] font-semibold text-[#1B1E4A] hover:text-[#D21319] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#686979]" />
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-lg border border-[#E5E3DA] bg-[#F7F6F1] py-2.5 pr-3 pl-9 text-sm text-[#1B1E4A] placeholder-[#686979] focus:border-[#1B1E4A] focus:bg-white"
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="pm-btn-primary flex w-full items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {mode === 'signin'
              ? 'Sign In'
              : mode === 'signup'
                ? 'Create Account'
                : 'Send Reset Email'}
          </button>
        </form>

        <div className="mt-4 text-center text-xs text-[#686979]">
          {mode === 'reset' ? (
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
                setResetSent(false);
              }}
              className="font-semibold text-[#D21319] hover:underline"
            >
              Back to Sign In
            </button>
          ) : (
            <>
              {mode === 'signin' ? "Don't have an account?" : 'Already have an account?'}{' '}
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'signin' ? 'signup' : 'signin');
                  setError(null);
                }}
                className="font-semibold text-[#D21319] hover:underline"
              >
                {mode === 'signin' ? 'Sign Up' : 'Sign In'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
