import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Flame,
  Heart,
  MapPin,
  Mic2,
  Music,
  Palette,
  Search,
  Smile,
  Sparkles,
  Theater,
  Trophy,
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
    targetIso: '2027-01-28T19:00:00Z',
    price: 2499,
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
    targetIso: '2027-02-15T09:00:00Z',
    price: 1499,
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
    targetIso: '2027-02-24T19:30:00Z',
    price: 1999,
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
    event_code: 'EVT-COM-505',
    name: 'Midnight Stand-Up Collective',
    venue: 'Canvas Laugh Club, Delhi',
    category: 'comedy',
    date_time: '2027-03-14T20:30:00Z',
    ticket_price: '799.00',
    seats_available: 12,
  },
  {
    id: 6,
    event_code: 'EVT-ART-606',
    name: 'Lumina Digital Arts Expo',
    venue: 'UB City Gallery, Bengaluru',
    category: 'arts',
    date_time: '2027-03-22T11:00:00Z',
    ticket_price: '599.00',
    seats_available: 90,
  },
  {
    id: 7,
    event_code: 'EVT-CON-707',
    name: 'Indie Acoustic Nights',
    venue: 'Indiranagar Amphitheatre, Bengaluru',
    category: 'concert',
    date_time: '2027-04-02T19:00:00Z',
    ticket_price: '999.00',
    seats_available: 35,
  },
  {
    id: 8,
    event_code: 'EVT-SPT-808',
    name: 'Bengaluru Marathon Pro',
    venue: 'Cubbon Park Arena, Bengaluru',
    category: 'sports',
    date_time: '2027-04-12T06:00:00Z',
    ticket_price: '899.00',
    seats_available: 210,
  },
];

const CATEGORY_TILES = [
  {
    key: 'concert',
    label: 'Concerts',
    Icon: Music,
    gradient: 'from-[#5145F5] to-[#3B30C8]',
  },
  {
    key: 'sports',
    label: 'Sports',
    Icon: Trophy,
    gradient: 'from-[#2563EB] to-[#1D4ED8]',
  },
  {
    key: 'theatre',
    label: 'Theatre',
    Icon: Theater,
    gradient: 'from-[#DB2777] to-[#BE185D]',
  },
  {
    key: 'comedy',
    label: 'Comedy',
    Icon: Smile,
    gradient: 'from-[#D97706] to-[#B45309]',
  },
  {
    key: 'conference',
    label: 'Conference',
    Icon: Mic2,
    gradient: 'from-[#0D9488] to-[#0F766E]',
  },
  {
    key: 'arts',
    label: 'Arts',
    Icon: Palette,
    gradient: 'from-[#6366F1] to-[#4338CA]',
  },
];

function computeCountdown(targetIso) {
  const diffMs = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    mins: String(mins).padStart(2, '0'),
    secs: String(secs).padStart(2, '0'),
  };
}

function formatShortDate(isoString) {
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

function ExploreEventCard({
  event,
  wishlisted,
  onToggleWishlist,
  onBook,
  demoLoading,
}) {
  const isSoldOut = event.seats_available === 0;
  const isSellingFast = event.seats_available > 0 && event.seats_available <= 20;

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1.5 hover:shadow-xl">
      <div className="relative aspect-video overflow-hidden bg-slate-900">
        <img
          src={getEventImage(event)}
          alt={event.name}
          onError={(e) => {
            e.currentTarget.src = getEventImage({ category: event.category });
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/15 to-transparent" />

        <span className="absolute left-3 top-3 rounded-xl bg-white/95 px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm backdrop-blur-sm">
          {formatShortDate(event.date_time)}
        </span>

        <button
          type="button"
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={() => onToggleWishlist(event.id)}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur-sm transition-transform duration-200 hover:scale-110 active:scale-95"
        >
          <Heart
            className={`h-4 w-4 transition-all duration-200 ${
              wishlisted ? 'scale-110 fill-rose-500 text-rose-500' : 'text-slate-600'
            }`}
          />
        </button>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold backdrop-blur-sm ${
              isSoldOut
                ? 'bg-rose-500/90 text-white'
                : isSellingFast
                ? 'bg-amber-500/90 text-white'
                : 'bg-white/95 text-slate-800'
            }`}
          >
            {!isSoldOut && !isSellingFast && (
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#12B981] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#12B981]" />
              </span>
            )}
            {isSoldOut
              ? 'Sold Out'
              : isSellingFast
              ? 'Selling fast'
              : 'Available'}
          </span>

          <span className="rounded-full bg-[#5145F5] px-2.5 py-1 font-semibold uppercase tracking-wide text-white shadow-sm">
            {event.category}
          </span>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <h3 className="line-clamp-1 text-base font-bold text-slate-900">
            {event.name}
          </h3>
          <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[#5145F5]" />
            <span className="truncate">{event.venue}</span>
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {formatEventDate(event.date_time)}
          </p>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3.5">
          <div>
            <span className="text-[11px] text-slate-400">Starts at</span>
            <p className="text-base font-bold text-slate-900">
              ₹{formatInr(event.ticket_price)}{' '}
              <span className="text-xs font-normal text-slate-500">onwards</span>
            </p>
          </div>
          <button
            type="button"
            disabled={demoLoading || isSoldOut}
            onClick={onBook}
            className="rounded-xl bg-[#5145F5] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isSoldOut ? 'Sold Out' : 'Book Now'}
          </button>
        </div>
      </div>
    </article>
  );
}

export default function ExplorePage() {
  const { isAuthenticated, loginAsDemo } = useAuth();
  const navigate = useNavigate();
  const carouselRef = useRef(null);

  const [slideIndex, setSlideIndex] = useState(0);
  const [countdown, setCountdown] = useState(() =>
    computeCountdown(SPOTLIGHT_SLIDES[0].targetIso)
  );
  const [activeCategory, setActiveCategory] = useState('all');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [selectedDate, setSelectedDate] = useState('');
  const [appliedFilters, setAppliedFilters] = useState({
    keyword: '',
    city: '',
    date: '',
  });
  const [wishlistIds, setWishlistIds] = useState({});
  const [events, setEvents] = useState(SHOWCASE_EVENTS);
  const [demoLoading, setDemoLoading] = useState(false);

  const activeSlide = SPOTLIGHT_SLIDES[slideIndex];

  useEffect(() => {
    setCountdown(computeCountdown(activeSlide.targetIso));
    const timer = setInterval(() => {
      setCountdown(computeCountdown(activeSlide.targetIso));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeSlide.targetIso]);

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

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedFilters({
      keyword: searchKeyword.trim().toLowerCase(),
      city: selectedCity.trim().toLowerCase(),
      date: selectedDate,
    });
  };

  const handleResetFilters = () => {
    setSearchKeyword('');
    setSelectedCity('');
    setSelectedDate('');
    setActiveCategory('all');
    setAppliedFilters({ keyword: '', city: '', date: '' });
  };

  const scrollCarousel = (direction) => {
    carouselRef.current?.scrollBy?.({
      left: direction * 340,
      behavior: 'smooth',
    });
  };

  const hasActiveFilters =
    activeCategory !== 'all' ||
    Boolean(appliedFilters.keyword || appliedFilters.city || appliedFilters.date);

  const filteredEvents = events.filter((ev) => {
    const cat = ev.category?.toLowerCase() || '';
    if (activeCategory !== 'all') {
      if (activeCategory === 'concert') {
        if (cat !== 'concert' && cat !== 'concerts') return false;
      } else if (!cat.includes(activeCategory)) {
        return false;
      }
    }

    if (appliedFilters.keyword) {
      const hay = `${ev.name} ${ev.venue} ${ev.category}`.toLowerCase();
      if (!hay.includes(appliedFilters.keyword)) return false;
    }

    if (appliedFilters.city) {
      if (!ev.venue?.toLowerCase().includes(appliedFilters.city)) return false;
    }

    if (appliedFilters.date) {
      const evDate = new Date(ev.date_time).toISOString().slice(0, 10);
      if (evDate !== appliedFilters.date) return false;
    }

    return true;
  });

  const trendingEvents = filteredEvents.slice(0, 3);
  const nearYouEvents = filteredEvents.slice(0, 4);
  const upcomingEvents = filteredEvents;
  const dealEvents = filteredEvents.slice(-3);

  return (
    <div className="min-h-screen bg-[#F5F6FC]">
      <Navbar />

      <section className="relative flex min-h-[460px] items-center overflow-hidden bg-gradient-to-br from-[#17152B] via-[#241B56] to-[#17152B] text-white">
        <div className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-[#5145F5]/25 blur-3xl" />
        <div className="pointer-events-none absolute -right-24 bottom-0 h-96 w-96 rounded-full bg-[#5145F5]/25 blur-3xl" />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-3 py-1 text-xs font-bold uppercase tracking-wider text-rose-300 ring-1 ring-rose-400/30">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-rose-400" />
                  LIVE EVENTS
                </span>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-200 backdrop-blur-sm">
                  {activeSlide.category}
                </span>
              </div>

              <h1 className="text-4xl font-bold leading-tight tracking-tight lg:text-[42px]">
                {activeSlide.title}
              </h1>
              <p className="max-w-xl text-sm text-slate-300 sm:text-base">
                {activeSlide.tagline}
              </p>

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-200 sm:text-sm">
                <span className="inline-flex items-center gap-2">
                  <CalendarDays className="h-4 w-4 text-indigo-300" />
                  {activeSlide.date}
                </span>
                <span className="inline-flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-indigo-300" />
                  {activeSlide.venue}
                </span>
              </div>

              <p className="text-base font-bold text-indigo-200">
                ₹{formatInr(activeSlide.price)}{' '}
                <span className="text-sm font-normal text-slate-300">onwards</span>
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="button"
                  disabled={demoLoading}
                  onClick={handleBookOrDemo}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#5145F5] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-[#5145F5]/40 transition hover:bg-[#4338CA] hover:shadow-[#5145F5]/60 disabled:opacity-60"
                >
                  <span>Book Tickets</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
                {!isAuthenticated && (
                  <button
                    type="button"
                    disabled={demoLoading}
                    onClick={handleBookOrDemo}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-60"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      {demoLoading ? 'Signing in...' : 'Instant Demo Access'}
                    </span>
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-white/10 p-2.5 shadow-2xl backdrop-blur-md">
                <div className="relative aspect-video overflow-hidden rounded-xl">
                  <img
                    key={activeSlide.id}
                    src={activeSlide.image_url}
                    alt={activeSlide.title}
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#17152B]/90 via-transparent to-transparent" />

                  <div className="absolute inset-x-3 bottom-3 grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: 'DAYS', value: countdown.days },
                      { label: 'HRS', value: countdown.hours },
                      { label: 'MINS', value: countdown.mins },
                      { label: 'SECS', value: countdown.secs },
                    ].map((unit) => (
                      <div
                        key={unit.label}
                        className="rounded-xl border border-white/15 bg-white/10 px-2 py-2 backdrop-blur-md"
                      >
                        <p className="font-mono text-lg font-bold text-white sm:text-xl">
                          {unit.value}
                        </p>
                        <p className="text-[10px] font-semibold tracking-wider text-indigo-200">
                          {unit.label}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 flex items-center justify-between">
            <div className="flex items-center gap-2">
              {SPOTLIGHT_SLIDES.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  aria-label={`Show slide ${idx + 1}`}
                  onClick={() => setSlideIndex(idx)}
                  className={`h-2 rounded-full transition-all ${
                    idx === slideIndex
                      ? 'w-8 bg-[#5145F5]'
                      : 'w-2 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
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
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Next spotlight"
                onClick={() =>
                  setSlideIndex((prev) => (prev + 1) % SPOTLIGHT_SLIDES.length)
                }
                className="flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-7xl space-y-12 px-4 pb-16 sm:px-6">
        <section className="relative z-20 -mt-8 rounded-2xl border border-slate-100 bg-white p-5 shadow-xl sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Find your next experience
            </h2>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-xs font-semibold text-[#5145F5] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                SEARCH
              </label>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  aria-label="Search events"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Search concerts, sports, events..."
                  className="h-12 w-full rounded-xl border border-slate-200 pl-10 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#5145F5] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                LOCATION
              </label>
              <select
                aria-label="Filter by city"
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-700 focus:border-[#5145F5] focus:outline-none"
              >
                <option value="">All Cities</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
                <option value="Bengaluru">Bengaluru</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                DATES
              </label>
              <input
                type="date"
                aria-label="Select date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="h-12 w-full rounded-xl border border-slate-200 px-3.5 text-sm text-slate-700 focus:border-[#5145F5] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-[#5145F5] px-5 text-sm font-semibold text-white shadow-sm shadow-[#5145F5]/25 transition hover:bg-[#4338CA]"
            >
              <Search className="h-4 w-4" />
              <span>Search Events</span>
            </button>
          </form>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-400">Popular:</span>
            {[
              { label: 'Concerts near me', action: () => setActiveCategory('concert') },
              { label: 'Sports events', action: () => setActiveCategory('sports') },
              { label: 'Weekend events', action: () => setActiveCategory('all') },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={chip.action}
                className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-600 transition hover:border-[#5145F5]/40 hover:bg-[#5145F5]/5 hover:text-[#5145F5]"
              >
                {chip.label}
              </button>
            ))}
          </div>
        </section>

        <section id="categories" className="scroll-mt-24">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-slate-900">
              Browse by Category
            </h2>
            {activeCategory !== 'all' && (
              <button
                type="button"
                onClick={() => setActiveCategory('all')}
                className="text-xs font-semibold text-[#5145F5] hover:underline"
              >
                Show All
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {CATEGORY_TILES.map(({ key, label, Icon, gradient }) => {
              const isActive = activeCategory === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setActiveCategory((prev) => (prev === key ? 'all' : key))
                  }
                  className={`group flex flex-col items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-br ${gradient} p-5 text-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
                    isActive ? 'ring-4 ring-[#5145F5]/30 scale-[1.02]' : ''
                  }`}
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="text-sm font-semibold">{label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {filteredEvents.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-14 text-center">
            <p className="text-sm text-slate-500">
              No events match your current filters.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-3 rounded-xl bg-[#5145F5] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4338CA]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <>
            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-slate-900">
                  Trending This Week
                </h2>
                <p className="text-sm text-slate-500">
                  Most popular live experiences selling fast right now.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {trendingEvents.map((event) => (
                  <ExploreEventCard
                    key={`trend-${event.id}`}
                    event={event}
                    wishlisted={Boolean(wishlistIds[event.id])}
                    onToggleWishlist={toggleWishlist}
                    onBook={handleBookOrDemo}
                    demoLoading={demoLoading}
                  />
                ))}
              </div>
            </section>

            <section>
              <div className="mb-5">
                <h2 className="text-xl font-bold text-slate-900">
                  {appliedFilters.city
                    ? `Events Near You — ${selectedCity}`
                    : 'Events Near You'}
                </h2>
                <p className="text-sm text-slate-500">
                  Compact picks at top venues across your city.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {nearYouEvents.map((event) => (
                  <div
                    key={`near-${event.id}`}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <img
                        src={getEventImage(event)}
                        alt={event.name}
                        className="h-20 w-24 shrink-0 rounded-xl object-cover"
                      />
                      <div className="min-w-0">
                        <span className="inline-block rounded-full bg-[#5145F5]/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[#5145F5]">
                          {event.category}
                        </span>
                        <h3 className="mt-1 truncate text-sm font-bold text-slate-900">
                          {event.name}
                        </h3>
                        <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
                          <MapPin className="h-3 w-3 shrink-0 text-[#5145F5]" />
                          {event.venue}
                        </p>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-slate-900">
                        ₹{formatInr(event.ticket_price)}
                      </p>
                      <button
                        type="button"
                        onClick={handleBookOrDemo}
                        className="mt-1.5 rounded-lg bg-[#5145F5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
                      >
                        Book
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section>
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Upcoming Events
                  </h2>
                  <p className="text-sm text-slate-500">
                    Swipe through upcoming concerts, sports, and shows.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Scroll upcoming left"
                    onClick={() => scrollCarousel(-1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Scroll upcoming right"
                    onClick={() => scrollCarousel(1)}
                    className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm hover:bg-slate-50"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div
                ref={carouselRef}
                className="flex gap-5 overflow-x-auto pb-3 scroll-smooth"
              >
                {upcomingEvents.map((event) => (
                  <div key={`up-${event.id}`} className="w-80 shrink-0">
                    <ExploreEventCard
                      event={event}
                      wishlisted={Boolean(wishlistIds[event.id])}
                      onToggleWishlist={toggleWishlist}
                      onBook={handleBookOrDemo}
                      demoLoading={demoLoading}
                    />
                  </div>
                ))}
              </div>
            </section>

            <section className="overflow-hidden rounded-3xl bg-[#17152B] p-6 text-white shadow-xl sm:p-8">
              <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5145F5] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
                    <Flame className="h-3.5 w-3.5" />
                    Last-Minute Deals
                  </span>
                  <h2 className="mt-2.5 text-2xl font-bold">
                    Final Seats Before Doors Close
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={handleBookOrDemo}
                  className="inline-flex items-center gap-2 self-start rounded-xl bg-[#5145F5] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#4338CA] sm:self-auto"
                >
                  <span>Grab Tickets</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-4 md:grid-cols-3">
                {dealEvents.map((event) => (
                  <div
                    key={`deal-${event.id}`}
                    className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
                  >
                    <div>
                      <span className="text-xs font-semibold uppercase text-indigo-300">
                        {event.category}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-white">
                        {event.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-300">{event.venue}</p>
                    </div>
                    <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                      <span className="text-sm font-bold text-white">
                        ₹{formatInr(event.ticket_price)}
                      </span>
                      <button
                        type="button"
                        onClick={handleBookOrDemo}
                        className="rounded-lg bg-[#5145F5] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#4338CA]"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
