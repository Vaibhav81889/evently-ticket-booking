import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import { Sparkles, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PasswordInput from './PasswordInput';

export default function SignInModal({ isOpen, onClose }) {
  const { login, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login({ email: email.trim(), password });
      onClose();
      navigate(signedInUser.role === 'admin' ? '/admin' : '/events', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setError('');
    setDemoLoading(true);
    try {
      await loginAsDemo();
      onClose();
      navigate('/events', { replace: true });
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setDemoLoading(false);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-modal-title"
        className="relative my-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8"
      >
        <button
          type="button"
          aria-label="Close sign in dialog"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-lg font-bold text-slate-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#4F46E5] text-white">
            <Ticket className="h-4 w-4" />
          </span>
          <span>Evently</span>
        </div>

        <h2
          id="signin-modal-title"
          className="mt-4 text-2xl font-bold text-slate-900"
        >
          Sign in to Evently
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Enter your credentials or launch an instant demo session.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
          <div>
            <label
              htmlFor="modal-login-email"
              className="block text-sm font-medium text-slate-700"
            >
              Email
            </label>
            <input
              id="modal-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#4F46E5] focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label
              htmlFor="modal-login-password"
              className="block text-sm font-medium text-slate-700"
            >
              Password
            </label>
            <PasswordInput
              id="modal-login-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            disabled={submitting || demoLoading}
            className="w-full rounded-xl bg-[#4F46E5] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338CA] disabled:opacity-60"
          >
            {submitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <button
          type="button"
          disabled={submitting || demoLoading}
          onClick={handleDemoLogin}
          className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-[#EEF0FF] px-4 py-2.5 text-sm font-semibold text-[#4F46E5] transition hover:bg-indigo-100 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" />
          <span>{demoLoading ? 'Signing in...' : 'Instant Demo Login'}</span>
        </button>

        <p className="mt-5 text-center text-sm text-slate-600">
          New to Evently?{' '}
          <Link
            to="/register"
            onClick={onClose}
            className="font-semibold text-[#4F46E5] hover:text-[#4338CA]"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>,
    document.body
  );
}
