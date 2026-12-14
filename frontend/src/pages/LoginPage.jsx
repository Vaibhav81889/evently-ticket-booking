import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import PasswordInput from '../components/PasswordInput';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const signedInUser = await login({ email: email.trim(), password });
      navigate(signedInUser.role === 'admin' ? '/admin' : '/events', {
        replace: true,
      });
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-[#0E0F12] text-white lg:grid-cols-2">
      <div className="hidden flex-col justify-between border-r border-white/10 bg-[#16181D] p-12 text-white lg:flex">
        <Link to="/" className="flex items-center gap-2.5 text-xl font-bold">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F59E0B] text-[#0E0F12]">
            <Ticket className="h-5 w-5" />
          </span>
          <span>Evently</span>
        </Link>
        <div className="max-w-md space-y-4">
          <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-400">
            Live Events &amp; Digital Passes
          </span>
          <h1 className="text-4xl font-bold leading-tight">
            Curated live events, booked in seconds.
          </h1>
          <p className="text-slate-400">
            Discover concerts, conferences, sports, and theatre with instant QR entry passes.
          </p>
        </div>
        <p className="text-xs text-slate-500">Evently Ticketing Platform</p>
      </div>

      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#16181D] p-8 shadow-2xl">
          <h2 className="text-2xl font-bold text-white">Sign in to Evently</h2>
          <p className="mt-1 text-sm text-slate-400">
            Enter your credentials to access your tickets.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-200"
              >
                Email
              </label>
              <input
                id="login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none focus:ring-2 focus:ring-amber-500/25"
                placeholder="you@example.com"
                required
              />
            </div>

            <div>
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-200"
              >
                Password
              </label>
              <PasswordInput
                id="login-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign in'}
            </button>
          </form>

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setEmail('demo@evently.com');
                setPassword('DemoUser123!');
              }}
              className="rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-[#272B35]"
            >
              Fill Demo User
            </button>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@evently.com');
                setPassword('AdminPass123!');
              }}
              className="rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:bg-[#272B35]"
            >
              Fill Admin
            </button>
          </div>

          <p className="mt-6 text-center text-sm text-slate-400">
            New to Evently?{' '}
            <Link
              to="/register"
              className="font-semibold text-amber-400 hover:text-amber-300"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
