import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  LogOut,
  Settings,
  Sparkles,
  Ticket,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SignInModal from './SignInModal';

const NOTIFICATIONS = [
  {
    id: 'n1',
    title: 'Instant Digital Passes Ready',
    detail: 'Your confirmed bookings include scannable QR entry codes.',
    time: 'Just now',
  },
  {
    id: 'n2',
    title: 'Weekend Concert Drops',
    detail: 'New arena seats released for Mumbai & Bengaluru.',
    time: '2h ago',
  },
];

export default function Navbar() {
  const { user, logout, loginAsDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [demoLoading, setDemoLoading] = useState(false);
  const [signInOpen, setSignInOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const navActionsRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (navActionsRef.current && !navActionsRef.current.contains(e.target)) {
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const handleLogout = () => {
    setProfileOpen(false);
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
      ? 'rounded-full bg-amber-500/15 px-4 py-2 text-sm font-semibold text-amber-400 border border-amber-500/30 transition'
      : 'rounded-full px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white';
  };

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <header className="sticky top-0 z-40 h-[68px] border-b border-white/10 bg-[#0E0F12]/90 text-white backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-7">
          <Link
            to="/"
            className="flex items-center gap-3 text-xl font-bold tracking-tight text-white"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F59E0B] text-[#0E0F12] shadow-sm">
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
          <div ref={navActionsRef} className="relative flex items-center gap-2.5 sm:gap-3">
            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((prev) => !prev);
                  setProfileOpen(false);
                }}
                className="relative flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#1F222A] text-slate-300 transition hover:bg-[#272B35] hover:text-white"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#F59E0B] ring-2 ring-[#0E0F12]" />
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-white/10 bg-[#16181D] p-3 shadow-2xl">
                  <p className="px-2 py-1 text-xs font-semibold uppercase tracking-wider text-amber-400">
                    Notifications
                  </p>
                  <div className="mt-2 space-y-2">
                    {NOTIFICATIONS.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-white/5 bg-[#1F222A] p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-white">
                            {item.title}
                          </p>
                          <span className="text-[10px] text-slate-400">
                            {item.time}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {item.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                type="button"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((prev) => !prev);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2 rounded-full border border-white/10 bg-[#16181D] px-2.5 py-1.5 transition hover:border-amber-500/40"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-[#0E0F12]">
                  {userInitial}
                </span>
                <span className="text-sm font-semibold text-white">
                  {user.name}
                </span>
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-400">
                  {user.role}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-white/10 bg-[#16181D] p-2 shadow-2xl">
                  <div className="border-b border-white/10 px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <UserIcon className="h-4 w-4 text-amber-400" />
                      <span className="text-xs font-semibold text-white">
                        My Profile
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-slate-400">
                      {user.email}
                    </p>
                  </div>

                  <div className="py-1">
                    <Link
                      to="/bookings"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-[#1F222A]"
                    >
                      <Ticket className="h-4 w-4 text-amber-400" />
                      <span>My Bookings</span>
                    </Link>
                    <Link
                      to="/events"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-[#1F222A]"
                    >
                      <Settings className="h-4 w-4 text-amber-400" />
                      <span>Settings</span>
                    </Link>
                  </div>

                  <div className="border-t border-white/10 pt-1">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/10"
                    >
                      <LogOut className="h-4 w-4" />
                      <span>Log out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              disabled={demoLoading}
              onClick={handleDemoLogin}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#1F222A] px-4 py-2 text-sm font-semibold text-slate-200 transition hover:bg-[#272B35] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>{demoLoading ? 'Signing in...' : 'Demo Login'}</span>
            </button>
            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="rounded-full bg-[#F59E0B] px-5 py-2 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706]"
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
