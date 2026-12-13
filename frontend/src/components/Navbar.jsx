import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, ChevronDown, LogOut, Sparkles, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SignInModal from './SignInModal';

export default function Navbar() {
  const { user, logout, loginAsDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [demoLoading, setDemoLoading] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);

  const handleLogout = () => {
    navigate('/', { replace: true });
    logout();
  };

  const handleDemoLogin = async () => {
    setDemoLoading(true);
    try {
      await loginAsDemo();
      navigate('/events');
    } finally {
      setDemoLoading(false);
    }
  };

  const handleCategoriesClick = () => {
    if (location.pathname !== '/') {
      navigate('/#categories');
      return;
    }
    const target = document.getElementById('categories');
    target?.scrollIntoView?.({ behavior: 'smooth' });
  };

  const navLinkClass = (path) => {
    const isActive = location.pathname === path;
    return isActive
      ? 'rounded-xl bg-[#5145F5]/10 px-4 py-2 text-sm font-semibold text-[#5145F5] transition'
      : 'rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900';
  };

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-40 h-[68px] border-b border-slate-200/70 bg-white/95 shadow-sm backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Link
            to="/"
            className="flex items-center gap-3 text-xl font-bold tracking-tight text-slate-900"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#5145F5] text-white shadow-sm shadow-[#5145F5]/30">
              <Ticket className="h-5 w-5" />
            </span>
            <span>Evently</span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link to="/" className={navLinkClass('/')}>
              Explore
            </Link>
            {!user && (
              <button
                type="button"
                onClick={handleCategoriesClick}
                className="hidden rounded-xl px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 sm:inline-block"
              >
                Categories
              </button>
            )}
            {user && (
              <>
                <Link to="/events" className={navLinkClass('/events')}>
                  Discover
                </Link>
                <Link to="/bookings" className={navLinkClass('/bookings')}>
                  My Bookings
                </Link>
                {user.role === 'admin' && (
                  <Link to="/admin" className={navLinkClass('/admin')}>
                    Admin
                  </Link>
                )}
              </>
            )}
          </nav>
        </div>

        {user ? (
          <div className="flex items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              aria-label="Notifications"
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 sm:inline-flex"
            >
              <Bell className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white px-2.5 py-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#5145F5] text-xs font-bold text-white">
                {userInitial}
              </span>
              <span className="hidden text-sm font-semibold text-slate-800 sm:inline">
                {user.name}
              </span>
              <span className="rounded-full bg-[#5145F5]/10 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#5145F5]">
                {user.role}
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/80 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              disabled={demoLoading}
              onClick={handleDemoLogin}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#5145F5]" />
              <span>{demoLoading ? 'Signing in...' : 'Demo Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="rounded-xl bg-[#5145F5] px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-[#5145F5]/25 transition hover:bg-[#4338CA]"
            >
              Sign In
            </button>
          </div>
        )}
      </div>
      <SignInModal isOpen={signInOpen} onClose={() => setSignInOpen(false)} />
    </header>
  );
}
