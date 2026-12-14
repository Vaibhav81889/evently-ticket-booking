import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  Heart,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Mic2,
  Music,
  Sparkles,
  Theater,
  Ticket,
  Trophy,
} from 'lucide-react';
import { fetchEvents } from '../api/events';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { formatEventDate, formatInr } from '../components/EventCard';
import { getEventImage } from '../utils/eventImages';
import EventMap from '../components/EventMap';

const HERO_IMAGE =
  'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1600&q=80';

const SHOWCASE_EVENTS = [
  {
    id: 1,
    event_code: 'EVT-CON-101',
    name: 'Arijit Singh Live',
    venue: 'DY Patil Stadium, Mumbai',
    category: 'concert',
    date_time: '2027-01-28T19:00:00Z',
    ticket_price: '2499.00',
    seats_available: 140,
  },
  {
    id: 2,
    event_code: 'EVT-CNF-202',
    name: 'TechSummit 2026',
    venue: 'Jio World Convention Centre, Mumbai',
    category: 'conference',
    date_time: '2027-02-15T09:00:00Z',
    ticket_price: '1499.00',
    seats_available: 85,
  },
  {
    id: 3,
    event_code: 'EVT-SPT-303',
    name: 'India vs Australia (T20)',
    venue: 'Wankhede Stadium, Mumbai',
    category: 'sports',
    date_time: '2027-02-24T19:30:00Z',
    ticket_price: '1999.00',
    seats_available: 18,
  },
  {
    id: 4,
    event_code: 'EVT-THT-404',
    name: 'Mughal-e-Azam Musical',
    venue: 'NCPA Theatre, Mumbai',
    category: 'theatre',
    date_time: '2027-03-05T18:30:00Z',
    ticket_price: '1299.00',
    seats_available: 48,
  },
  {
    id: 5,
    event_code: 'EVT-CON-707',
    name: 'Indie Acoustic Nights',
    venue: 'Indiranagar Amphitheatre, Bengaluru',
    category: 'concert',
    date_time: '2027-04-02T19:00:00Z',
    ticket_price: '999.00',
    seats_available: 35,
  },
  {
    id: 6,
    event_code: 'EVT-SPT-808',
    name: 'Bengaluru Marathon Pro',
    venue: 'Cubbon Park Arena, Bengaluru',
    category: 'sports',
    date_time: '2027-04-12T06:00:00Z',
    ticket_price: '899.00',
    seats_available: 210,
  },
];

const CATEGORY_CARDS = [
  {
    key: 'concert',
    title: 'Concerts',
    subtitle: 'Arena tours & live gigs',
    Icon: Music,
    image:
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=800&q=80',
  },
  {
    key: 'sports',
    title: 'Sports',
    subtitle: 'Cricket, football & marathons',
    Icon: Trophy,
    image:
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=800&q=80',
  },
  {
    key: 'theatre',
    title: 'Theatre',
    subtitle: 'Musicals & stage dramas',
    Icon: Theater,
    image:
      'https://images.unsplash.com/photo-1503095396549-807759245b35?auto=format&fit=crop&w=800&q=80',
  },
  {
    key: 'conference',
    title: 'Conference',
    subtitle: 'Tech summits & keynotes',
    Icon: Mic2,
    image:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=800&q=80',
  },
];

function DarkShowcaseCard({
  event,
  wishlisted,
  onToggleWishlist,
  onBook,
  demoLoading,
}) {
  const isSoldOut = event.seats_available === 0;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#16181D] transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/40">
      <div className="relative aspect-video overflow-hidden bg-[#1F222A]">
        <img
          src={getEventImage(event)}
          alt={event.name}
          onError={(e) => {
            e.currentTarget.src = getEventImage({ category: event.category });
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0F12]/90 via-transparent to-transparent" />

        <div className="absolute right-3 top-3 flex items-center gap-2">
          <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-amber-400 backdrop-blur-sm">
            {event.category}
          </span>
          <button
            type="button"
            aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            onClick={() => onToggleWishlist(event.id)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0E0F12]/80 text-white backdrop-blur-sm transition hover:scale-110"
          >
            <Heart
              className={`h-4 w-4 ${
                wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-200'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="line-clamp-1 text-base font-bold text-white">
            {event.name}
          </h3>
          <div className="mt-2 space-y-1 text-xs text-slate-400">
            <p className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{formatEventDate(event.date_time)}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="truncate">{event.venue}</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <span className="text-[11px] text-slate-400">From</span>
            <p className="text-base font-bold text-white">
              ₹{formatInr(event.ticket_price)}
            </p>
          </div>
          <button
            type="button"
            disabled={demoLoading || isSoldOut}
            onClick={onBook}
            className="rounded-full bg-[#F59E0B] px-4 py-2 text-xs font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-400"
          >
            {isSoldOut ? 'Sold Out' : 'Get Tickets'}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ExplorePage() {
  const { isAuthenticated, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('all');
  const [viewMode, setViewMode] = useState('grid');
  const [wishlistIds, setWishlistIds] = useState({});
  const [events, setEvents] = useState(SHOWCASE_EVENTS);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    fetchEvents()
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setEvents(data);
        }
      })
      .catch(() => {
        // Keep curated showcase on transient error
      });
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  const handleBookOrDemo = async () => {
    if (isAuthenticated) {
      navigate('/events');
      return;
    }
    setDemoLoading(true);
    try {
      await loginAsDemo();
      navigate('/events');
    } catch {
      navigate('/login');
    } finally {
      setDemoLoading(false);
    }
  };

  const toggleWishlist = (id) => {
    setWishlistIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredEvents =
    activeCategory === 'all'
      ? events
      : events.filter((ev) => {
          const cat = ev.category?.toLowerCase() || '';
          if (activeCategory === 'concert') {
            return cat === 'concert' || cat === 'concerts';
          }
          return cat.includes(activeCategory);
        });

  const concertEvents = events.filter((ev) =>
    ev.category?.toLowerCase().includes('concert')
  );
  const sportsEvents = events.filter((ev) =>
    ev.category?.toLowerCase().includes('sports')
  );

  const activeCitiesCount = new Set(
    events.map((ev) => {
      const parts = String(ev.venue || '').split(',');
      return (parts[parts.length - 1] || ev.venue || '').trim().toLowerCase();
    })
  ).size;
  const totalOpenSeats = events.reduce(
    (sum, ev) => sum + Number(ev.seats_available || 0),
    0
  );

  return (
    <div className="min-h-screen bg-[#0E0F12] text-white">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 pt-8 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#16181D] p-8 shadow-2xl sm:p-12 lg:p-16">
          <img
            src={HERO_IMAGE}
            alt="Concert crowd"
            className="absolute inset-0 h-full w-full object-cover opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-[#0E0F12]/80 via-[#16181D]/85 to-[#16181D]" />

          <div className="relative z-10 mx-auto max-w-4xl text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-amber-400">
              <Sparkles className="h-3.5 w-3.5" />
              Live Experiences • Instant Digital Pass
            </span>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Book Your Favourite{' '}
              <span className="text-[#F59E0B]">Concerts &amp; Sports</span> Tickets
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-sm text-slate-300 sm:text-base">
              Discover arena tours, championship matches, theatre premieres, and tech conferences with verified instant seat reservation.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                disabled={demoLoading}
                onClick={handleBookOrDemo}
                className="inline-flex items-center gap-2 rounded-full bg-[#F59E0B] px-7 py-3.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
              >
                <span>Browse Events</span>
                <ArrowRight className="h-4 w-4" />
              </button>
              {!isAuthenticated && (
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={handleBookOrDemo}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-[#1F222A] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#272B35] disabled:opacity-60"
                >
                  <Sparkles className="h-4 w-4 text-amber-400" />
                  <span>{demoLoading ? 'Signing in...' : 'Instant Demo'}</span>
                </button>
              )}
            </div>

            <div className="mx-auto mt-12 grid max-w-3xl grid-cols-3 gap-4 rounded-2xl border border-white/10 bg-[#0E0F12]/80 p-5 backdrop-blur-md">
              <div>
                <p className="text-2xl font-extrabold text-white sm:text-3xl">
                  {events.length}
                </p>
                <p className="mt-1 text-xs text-slate-400">Events Listed</p>
              </div>
              <div className="border-x border-white/10">
                <p className="text-2xl font-extrabold text-amber-400 sm:text-3xl">
                  {activeCitiesCount}
                </p>
                <p className="mt-1 text-xs text-slate-400">Active Cities</p>
              </div>
              <div>
                <p className="text-2xl font-extrabold text-[#10B981] sm:text-3xl">
                  {totalOpenSeats}
                </p>
                <p className="mt-1 text-xs text-slate-400">Open Seats</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mt-8 border-y border-white/10 bg-[#16181D] py-3 text-center text-xs font-semibold tracking-wide text-amber-400 sm:text-sm">
        Concert ✦ Festival ✦ Verified Tickets ✦ Best Price ✦ Limited Offers ✦ Early Access
      </div>

      <main className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6">
        <section id="categories" className="scroll-mt-24">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Browse by Category</h2>
              <p className="mt-1 text-sm text-slate-400">
                Select a category to filter events instantly.
              </p>
            </div>
            {activeCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="text-xs font-semibold text-amber-400 hover:underline"
              >
                Reset Filter
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {CATEGORY_CARDS.map(({ key, title, subtitle, Icon, image }) => {
              const isActive = activeCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setActiveCategory((prev) => (prev === key ? 'all' : key))
                  }
                  className={`group relative flex h-44 flex-col items-center justify-center overflow-hidden rounded-2xl border text-center transition-all ${
                    isActive
                      ? 'border-[#F59E0B] ring-2 ring-[#F59E0B]'
                      : 'border-white/10 hover:border-amber-500/50'
                  }`}
                >
                  <img
                    src={image}
                    alt={title}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E0F12]/95 via-[#0E0F12]/70 to-[#0E0F12]/55" />

                  <div className="relative z-10 flex flex-col items-center px-4">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#F59E0B] text-[#0E0F12] shadow-lg">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-3 text-base font-bold text-white">{title}</h3>
                    <p className="mt-0.5 text-xs text-slate-300">{subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold text-white">Top Events</h2>
              <p className="mt-1 text-sm text-slate-400">
                Most popular live experiences trending this week.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="inline-flex rounded-full border border-white/10 bg-[#16181D] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    viewMode === 'grid'
                      ? 'bg-[#F59E0B] text-[#0E0F12]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('map')}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    viewMode === 'map'
                      ? 'bg-[#F59E0B] text-[#0E0F12]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <MapIcon className="h-3.5 w-3.5" />
                  Map (OSM)
                </button>
              </div>
              <button
                type="button"
                onClick={handleBookOrDemo}
                className="text-sm font-semibold text-amber-400 hover:text-amber-300"
              >
                View All →
              </button>
            </div>
          </div>

          {viewMode === 'map' ? (
            <EventMap events={filteredEvents} onSelectEvent={handleBookOrDemo} />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {filteredEvents.slice(0, 3).map((event) => (
                <DarkShowcaseCard
                  key={`top-${event.id}`}
                  event={event}
                  wishlisted={Boolean(wishlistIds[event.id])}
                  onToggleWishlist={toggleWishlist}
                  onBook={handleBookOrDemo}
                  demoLoading={demoLoading}
                />
              ))}
            </div>
          )}
        </section>

        {concertEvents.length > 0 && (
          <section>
            <div className="mb-6 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Featured Concerts
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Arena tours, acoustic sessions, and stadium nights.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBookOrDemo}
                className="text-sm font-semibold text-amber-400 hover:text-amber-300"
              >
                View All →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {concertEvents.slice(0, 3).map((event) => (
                <DarkShowcaseCard
                  key={`con-${event.id}`}
                  event={event}
                  wishlisted={Boolean(wishlistIds[event.id])}
                  onToggleWishlist={toggleWishlist}
                  onBook={handleBookOrDemo}
                  demoLoading={demoLoading}
                />
              ))}
            </div>
          </section>
        )}

        {sportsEvents.length > 0 && (
          <section>
            <div className="mb-6 flex items-end justify-between">
              <div>
                <h2 className="text-2xl font-bold text-white">
                  Featured Sports
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Floodlight matches, championships, and stadium action.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBookOrDemo}
                className="text-sm font-semibold text-amber-400 hover:text-amber-300"
              >
                View All →
              </button>
            </div>

            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {sportsEvents.slice(0, 3).map((event) => (
                <DarkShowcaseCard
                  key={`spt-${event.id}`}
                  event={event}
                  wishlisted={Boolean(wishlistIds[event.id])}
                  onToggleWishlist={toggleWishlist}
                  onBook={handleBookOrDemo}
                  demoLoading={demoLoading}
                />
              ))}
            </div>
          </section>
        )}

        <section className="rounded-3xl border border-amber-500/30 bg-[#16181D] p-8 text-center shadow-2xl sm:p-12">
          <h2 className="text-2xl font-extrabold text-white sm:text-3xl">
            Unlock Instant Event Access
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-400">
            Reserve front-row seats in seconds with atomic seat locking and instant digital QR passes.
          </p>
          <button
            type="button"
            disabled={demoLoading}
            onClick={handleBookOrDemo}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#F59E0B] px-7 py-3 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-60"
          >
            <span>{isAuthenticated ? 'Go to Discover' : 'Start Instant Demo'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#0E0F12] py-12 text-sm text-slate-400">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
          <div>
            <div className="flex items-center gap-2.5 text-lg font-bold text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#F59E0B] text-[#0E0F12]">
                <Ticket className="h-4 w-4" />
              </span>
              <span>Evently</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Full-stack event discovery, atomic seat reservation, and digital QR ticketing.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-white">Quick Links</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link to="/" className="hover:text-white">
                  Explore
                </Link>
              </li>
              <li>
                <Link to="/events" className="hover:text-white">
                  Discover Events
                </Link>
              </li>
              <li>
                <Link to="/bookings" className="hover:text-white">
                  My Bookings
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-white">Categories</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>Concerts</li>
              <li>Sports</li>
              <li>Theatre</li>
              <li>Conference</li>
            </ul>
          </div>

          <div>
            <h3 className="font-semibold text-white">Support</h3>
            <ul className="mt-3 space-y-2 text-xs">
              <li>Verified Digital Passes</li>
              <li>Instant Cancellation</li>
              <li>24/7 Venue Helpdesk</li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
}
