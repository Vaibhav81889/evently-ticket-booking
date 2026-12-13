import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PasswordInput from './PasswordInput';

export default function SignInModal({
  isOpen,
  onClose,
  initialMode = 'signin',
}) {
  const { login, register, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [isOpen, initialMode]);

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

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSignInSubmit = async (e) => {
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

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!name.trim()) {
      setError('Name must not be blank.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const credentials = {
        email: email.trim(),
        password,
      };
      await register({
        name: name.trim(),
        ...credentials,
      });
      await login(credentials);
      onClose();
      navigate('/events', { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create account.');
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

  const isRegister = mode === 'register';

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm sm:p-6">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="signin-modal-title"
        className="relative my-auto w-full max-w-md rounded-2xl border border-white/10 bg-[#131126] p-6 text-white shadow-2xl sm:p-8"
      >
        <button
          type="button"
          aria-label="Close sign in dialog"
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5 text-lg font-bold text-white">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/30">
            <Ticket className="h-4 w-4" />
          </span>
          <span>Evently</span>
        </div>

        <h2
          id="signin-modal-title"
          className="mt-4 text-2xl font-bold text-white"
        >
          {isRegister ? 'Create your account' : 'Sign in to Evently'}
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          {isRegister
            ? 'Sign up in seconds to start booking tickets.'
            : 'Enter your credentials or launch an instant demo session.'}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        {isRegister ? (
          <>
            <form
              onSubmit={handleRegisterSubmit}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="modal-register-name"
                  className="block text-sm font-medium text-slate-200"
                >
                  Name
                </label>
                <input
                  id="modal-register-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alice Smith"
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-register-email"
                  className="block text-sm font-medium text-slate-200"
                >
                  Email
                </label>
                <input
                  id="modal-register-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alice@example.com"
                  required
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-register-password"
                  className="block text-sm font-medium text-slate-200"
                >
                  Password
                </label>
                <PasswordInput
                  id="modal-register-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6D28D9] disabled:opacity-60"
              >
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-400">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchMode('signin')}
                className="font-semibold text-[#A78BFA] hover:text-white"
              >
                Sign in
              </button>
            </p>
          </>
        ) : (
          <>
            <form
              onSubmit={handleSignInSubmit}
              className="mt-5 space-y-4"
              noValidate
            >
              <div>
                <label
                  htmlFor="modal-login-email"
                  className="block text-sm font-medium text-slate-200"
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
                  className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-login-password"
                  className="block text-sm font-medium text-slate-200"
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
                className="w-full rounded-full bg-[#7C3AED] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#6D28D9] disabled:opacity-60"
              >
                {submitting ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <button
              type="button"
              disabled={submitting || demoLoading}
              onClick={handleDemoLogin}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-[#A78BFA] transition hover:bg-white/10 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>{demoLoading ? 'Signing in...' : 'Instant Demo Login'}</span>
            </button>

            <p className="mt-5 text-center text-sm text-slate-400">
              New to Evently?{' '}
              <button
                type="button"
                onClick={() => switchMode('register')}
                className="font-semibold text-[#A78BFA] hover:text-white"
              >
                Create an account
              </button>
            </p>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
