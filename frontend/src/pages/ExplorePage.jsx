import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  MapPin,
  Sparkles,
  Star,
} from 'lucide-react';
import { fetchEvents } from '../api/events';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { formatEventDate, formatInr } from '../components/EventCard';
import { getEventImage } from '../utils/eventImages';

const SPOTLIGHT_SLIDES = [
  {
    id: 'spot-1',
    title: 'Arijit Singh Live',
    category: 'Concerts',
    venue: 'DY Patil Stadium, Mumbai',
    date: 'Sat, Dec 28 • 7:00 PM',
    tagline: 'An unforgettable symphonic evening under the stars.',
    image_url:
      'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'spot-2',
    title: 'TechSummit 2026',
    category: 'Conference',
    venue: 'Jio World Convention Centre, Mumbai',
    date: 'Fri, Jan 15 • 9:00 AM',
    tagline: 'Keynotes, AI engineering workshops, and founder roundtables.',
    image_url:
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'spot-3',
    title: 'India vs Australia (T20)',
    category: 'Sports',
    venue: 'Wankhede Stadium, Mumbai',
    date: 'Sun, Jan 24 • 7:30 PM',
    tagline: 'High-voltage floodlight T20 action live from the stands.',
    image_url:
      'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?auto=format&fit=crop&w=1200&q=80',
  },
];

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
    venue: 'Jio World Convention Centre',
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
    seats_available: 62,
  },
  {
    id: 4,
    event_code: 'EVT-THT-404',
    name: 'Mughal-e-Azam Musical',
    venue: 'NCPA Jamshed Bhabha Theatre',
    category: 'theatre',
    date_time: '2027-03-05T18:30:00Z',
    ticket_price: '1299.00',
    seats_available: 48,
  },
];

const CATEGORY_CARDS = [
  { key: 'all', label: 'All Events' },
  { key: 'concert', label: 'Concerts' },
  { key: 'conference', label: 'Conference' },
  { key: 'sports', label: 'Sports' },
  { key: 'theatre', label: 'Theatre' },
  { key: 'comedy', label: 'Comedy & Arts' },
];

export default function ExplorePage() {
  const { isAuthenticated, loginAsDemo } = useAuth();
  const navigate = useNavigate();

  const [slideIndex, setSlideIndex] = useState(0);
  const [activeCategory, setActiveCategory] = useState('all');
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

  const activeSlide = SPOTLIGHT_SLIDES[slideIndex];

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

  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6">
        <section className="relative overflow-hidden rounded-3xl bg-slate-950 text-white shadow-lg">
          <img
            src={activeSlide.image_url}
            alt={activeSlide.title}
            className="absolute inset-0 h-full w-full object-cover opacity-45 transition-all duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-slate-950 via-slate-950/80 to-indigo-950/40" />

          <div className="relative z-10 flex flex-col justify-between gap-6 p-7 sm:p-12 lg:flex-row lg:items-end">
            <div className="max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#4F46E5] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
                  Spotlight
                </span>
                <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-slate-100 backdrop-blur-sm">
                  {activeSlide.category}
                </span>
              </div>

              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
                {activeSlide.title}
              </h1>
              <p className="text-sm text-slate-200 sm:text-base">
                {activeSlide.tagline}
              </p>

              <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-300 sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-4 w-4 text-indigo-300" />
                  {activeSlide.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-indigo-300" />
                  {activeSlide.venue}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={handleBookOrDemo}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#4F46E5] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#4338CA] disabled:opacity-60"
                >
                  <span>Explore &amp; Book</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    disabled={demoLoading}
                    onClick={handleBookOrDemo}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {demoLoading ? 'Signing in...' : 'Instant Demo Access'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous spotlight"
                onClick={() =>
                  setSlideIndex(
                    (prev) =>
                      (prev - 1 + SPOTLIGHT_SLIDES.length) %
                      SPOTLIGHT_SLIDES.length
                  )
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                aria-label="Next spotlight"
                onClick={() =>
                  setSlideIndex((prev) => (prev + 1) % SPOTLIGHT_SLIDES.length)
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm hover:bg-white/20"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          </div>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              Browse by Category
            </h2>
          </div>

          <div className="flex gap-3 overflow-x-auto pb-2">
            {CATEGORY_CARDS.map((cat) => {
              const isActive = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveCategory(cat.key)}
                  className={`shrink-0 rounded-2xl px-5 py-3 text-sm font-semibold transition ${
                    isActive
                      ? 'bg-[#4F46E5] text-white shadow-sm'
                      : 'border border-slate-200/80 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Recommended Events
              </h2>
              <p className="text-sm text-slate-500">
                Handpicked live experiences ready for instant booking.
              </p>
            </div>
          </div>

          {filteredEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
              No events in this category yet. Try selecting All Events.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredEvents.map((event) => (
                <article
                  key={event.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-900">
                    <img
                      src={getEventImage(event)}
                      alt={event.name}
                      onError={(e) => {
                        e.currentTarget.src = getEventImage({
                          category: event.category,
                        });
                      }}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-transparent to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white">
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-1 font-semibold backdrop-blur-sm">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {event.seats_available > 0
                          ? `${event.seats_available} seats`
                          : 'Sold Out'}
                      </span>
                      <span className="rounded-full bg-white/20 px-2.5 py-1 font-semibold uppercase tracking-wide backdrop-blur-sm">
                        {event.category}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <h3 className="line-clamp-1 text-base font-bold text-slate-900">
                        {event.name}
                      </h3>
                      <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                        {event.venue}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        {formatEventDate(event.date_time)}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                      <span className="text-sm font-bold text-slate-900">
                        ₹{formatInr(event.ticket_price)}
                      </span>
                      <button
                        type="button"
                        disabled={demoLoading}
                        onClick={handleBookOrDemo}
                        className="rounded-xl bg-[#EEF0FF] px-3.5 py-1.5 text-xs font-semibold text-[#4F46E5] transition hover:bg-[#4F46E5] hover:text-white disabled:opacity-60"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
