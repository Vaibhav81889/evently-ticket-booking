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
      ? 'rounded-full bg-[#7C3AED]/20 px-4 py-2 text-sm font-semibold text-[#A78BFA] ring-1 ring-[#7C3AED]/40 transition'
      : 'rounded-full px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white';
  };

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-40 h-[68px] border-b border-white/10 bg-[#0B0914]/90 text-white backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Link
            to="/"
            className="flex items-center gap-3 text-xl font-bold tracking-tight text-white"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/40">
              <Ticket className="h-5 w-5" />
            </span>
            <span>Evently</span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <Link to="/" className={navLinkClass('/')}>
              Explore
            </Link>
            {!user && (
              <>
                <Link to="/events" className={navLinkClass('/events')}>
                  Events
                </Link>
                <button
                  type="button"
                  onClick={handleCategoriesClick}
                  className="hidden rounded-full px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white sm:inline-block"
                >
                  Categories
                </button>
              </>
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
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-300 transition hover:bg-white/10 hover:text-white sm:inline-flex"
            >
              <Bell className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2 rounded-full border border-white/10 bg-[#131126] px-2.5 py-1.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7C3AED] text-xs font-bold text-white">
                {userInitial}
              </span>
              <span className="hidden text-sm font-semibold text-white sm:inline">
                {user.name}
              </span>
              <span className="rounded-full bg-[#7C3AED]/20 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-[#A78BFA]">
                {user.role}
              </span>
              <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:inline" />
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:bg-white/10 hover:text-white"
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
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-white/10 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-[#A78BFA]" />
              <span>{demoLoading ? 'Signing in...' : 'Demo Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="rounded-full bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-[#7C3AED]/30 transition hover:bg-[#6D28D9]"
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
