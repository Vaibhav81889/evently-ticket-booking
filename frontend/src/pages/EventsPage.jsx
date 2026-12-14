import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  Heart,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  Search,
  SlidersHorizontal,
  Ticket,
} from 'lucide-react';
import { fetchEvents, searchEvents } from '../api/events';
import { fetchMyBookings } from '../api/bookings';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import EventCard from '../components/EventCard';
import BookingModal from '../components/BookingModal';
import PaymentGatewayModal from '../components/PaymentGatewayModal';
import EventMap from '../components/EventMap';

const FAVORITES_STORAGE_KEY = 'evently_favorites';

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  date_from: '',
  date_to: '',
  min_price: '',
  max_price: '',
};

const CATEGORY_TABS = [
  { key: '', label: 'All Events' },
  { key: 'concert', label: 'Concerts' },
  { key: 'conference', label: 'Conferences' },
  { key: 'sports', label: 'Sports' },
  { key: 'theatre', label: 'Theatre' },
  { key: 'workshop', label: 'Workshops' },
  { key: 'exhibition', label: 'Exhibitions' },
];

function readFavoriteIds() {
  try {
    const raw = JSON.parse(localStorage.getItem(FAVORITES_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function padTwo(value) {
  return String(value).padStart(2, '0');
}

export default function EventsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState(readFavoriteIds);
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [sortBy, setSortBy] = useState('recommended');
  const [viewMode, setViewMode] = useState('grid');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [checkoutData, setCheckoutData] = useState(null);
  const [confirmationMessage, setConfirmationMessage] = useState('');

  const loadUpcomingEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchEvents();
      setEvents(data);
    } catch (err) {
      setError(err.message || 'Failed to load upcoming events.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUpcomingEvents();
    if (import.meta.env.MODE !== 'test') {
      fetchMyBookings()
        .then((data) => {
          if (Array.isArray(data)) setBookings(data);
        })
        .catch(() => {
          // Ignore non-critical summary fetch errors
        });
    }
  }, []);

  const handleFilterChange = (field) => (e) => {
    setFilters((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const runSearch = async (nextFilters) => {
    setLoading(true);
    setError('');
    setConfirmationMessage('');
    try {
      const data = await searchEvents(nextFilters);
      setEvents(data);
    } catch (err) {
      setError(err.message || 'Search failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const effective = { ...filters };
    if (freeOnly) {
      effective.max_price = '0';
    }
    await runSearch(effective);
  };

  const handleCategoryTab = async (categoryKey) => {
    const nextFilters = { ...filters, category: categoryKey };
    setFilters(nextFilters);
    if (
      !categoryKey &&
      !nextFilters.name &&
      !nextFilters.venue &&
      !nextFilters.date_from &&
      !nextFilters.date_to &&
      !nextFilters.min_price &&
      !nextFilters.max_price
    ) {
      await loadUpcomingEvents();
    } else {
      await runSearch(nextFilters);
    }
  };

  const handleClear = () => {
    setFilters(EMPTY_FILTERS);
    setOnlyAvailable(false);
    setFreeOnly(false);
    setOnlyFavorites(false);
    setConfirmationMessage('');
    loadUpcomingEvents();
  };

  const toggleFavorite = (eventId) => {
    setFavoriteIds((prev) => {
      const next = prev.includes(eventId)
        ? prev.filter((id) => id !== eventId)
        : [...prev, eventId];
      try {
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleBooked = (booking) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === booking.event_id
          ? {
              ...ev,
              seats_available: Math.max(0, ev.seats_available - booking.tickets),
            }
          : ev
      )
    );
    setBookings((prev) => [booking, ...prev]);
    setConfirmationMessage(
      `Booking confirmed! ${booking.tickets} ticket(s) reserved for ₹${Number(
        booking.total_price
      ).toFixed(2)}.`
    );
  };

  const firstName = user?.name?.trim()?.split(/\s+/)?.[0] || 'Explorer';
  const upcomingBookingsCount = bookings.filter(
    (b) => b.status === 'confirmed'
  ).length;

  const displayedEvents = [...events]
    .filter((ev) => {
      if (onlyFavorites && !favoriteIds.includes(ev.id)) return false;
      if (onlyAvailable && ev.seats_available <= 0) return false;
      if (freeOnly && Number(ev.ticket_price) > 0) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'price_asc') {
        return Number(a.ticket_price) - Number(b.ticket_price);
      }
      if (sortBy === 'price_desc') {
        return Number(b.ticket_price) - Number(a.ticket_price);
      }
      if (sortBy === 'date_asc') {
        return new Date(a.date_time) - new Date(b.date_time);
      }
      return 0;
    });

  const recommendedEvents =
    displayedEvents.length >= 3 ? displayedEvents.slice(0, 3) : [];

  return (
    <div className="min-h-screen bg-[#0E0F12] text-white">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6">
        <section className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#16181D] p-6 text-white shadow-xl sm:p-8">
          <div className="relative z-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-amber-400">
                WELCOME BACK 👋
              </span>
              <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Ready for your next experience, {firstName}?
              </h1>
              <p className="mt-1.5 text-sm text-slate-400">
                Discover concerts, sports, conferences and events happening around you.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 self-start rounded-full border border-white/10 bg-[#1F222A] px-3.5 py-1.5 text-xs font-medium text-slate-200 sm:self-auto">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              Discover events near your location
            </span>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => navigate('/bookings')}
            className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#16181D] p-5 text-left transition hover:border-amber-500/40"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                My Bookings
              </p>
              <p className="mt-1 text-2xl font-extrabold text-white">
                {padTwo(bookings.length)}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Ticket className="h-5 w-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            className={`flex items-center justify-between rounded-2xl border p-5 text-left transition ${
              onlyFavorites
                ? 'border-[#F59E0B] bg-amber-500/15'
                : 'border-white/10 bg-[#16181D] hover:border-amber-500/40'
            }`}
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Favorites
              </p>
              <p className="mt-1 text-2xl font-extrabold text-white">
                {padTwo(favoriteIds.length)}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-500/15 text-rose-400">
              <Heart className="h-5 w-5" />
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/bookings')}
            className="flex items-center justify-between rounded-2xl border border-white/10 bg-[#16181D] p-5 text-left transition hover:border-amber-500/40"
          >
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Upcoming
              </p>
              <p className="mt-1 text-2xl font-extrabold text-[#10B981]">
                {padTwo(upcomingBookingsCount)}
              </p>
            </div>
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#10B981]/15 text-[#10B981]">
              <CalendarDays className="h-5 w-5" />
            </span>
          </button>
        </section>

        <section className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((tab) => {
            const isActive = filters.category === tab.key;
            return (
              <button
                key={tab.label}
                type="button"
                onClick={() => handleCategoryTab(tab.key)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#F59E0B] text-[#0E0F12] shadow-sm'
                    : 'border border-white/10 bg-[#16181D] text-slate-300 hover:bg-[#1F222A] hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </section>

        <section className="rounded-2xl border border-white/10 bg-[#16181D] p-5 shadow-xl">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="filter-name"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                >
                  Event Name
                </label>
                <input
                  id="filter-name"
                  type="text"
                  value={filters.name}
                  onChange={handleFilterChange('name')}
                  placeholder="Search by name..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-venue"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                >
                  Venue
                </label>
                <input
                  id="filter-venue"
                  type="text"
                  value={filters.venue}
                  onChange={handleFilterChange('venue')}
                  placeholder="Search by venue or city..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-category"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                >
                  Category
                </label>
                <select
                  id="filter-category"
                  value={filters.category}
                  onChange={handleFilterChange('category')}
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
                >
                  <option value="">All Categories</option>
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="filter-min-price"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                  >
                    Min Price
                  </label>
                  <input
                    id="filter-min-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={filters.min_price}
                    onChange={handleFilterChange('min_price')}
                    placeholder="0"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-max-price"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                  >
                    Max Price
                  </label>
                  <input
                    id="filter-max-price"
                    type="number"
                    min="0"
                    step="0.01"
                    value={filters.max_price}
                    onChange={handleFilterChange('max_price')}
                    placeholder="5000"
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {showAdvanced && (
              <div className="grid gap-4 border-t border-white/10 pt-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label
                    htmlFor="filter-date-from"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                  >
                    From Date
                  </label>
                  <input
                    id="filter-date-from"
                    type="datetime-local"
                    value={filters.date_from}
                    onChange={handleFilterChange('date_from')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-date-to"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
                  >
                    To Date
                  </label>
                  <input
                    id="filter-date-to"
                    type="datetime-local"
                    value={filters.date_to}
                    onChange={handleFilterChange('date_to')}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
                  />
                </div>
                <label className="flex items-center gap-2 self-end rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-xs font-medium text-slate-200">
                  <input
                    type="checkbox"
                    checked={onlyAvailable}
                    onChange={(e) => setOnlyAvailable(e.target.checked)}
                    className="accent-[#F59E0B]"
                  />
                  Available seats only
                </label>
                <label className="flex items-center gap-2 self-end rounded-xl border border-white/10 bg-[#1F222A] px-3.5 py-2.5 text-xs font-medium text-slate-200">
                  <input
                    type="checkbox"
                    checked={freeOnly}
                    onChange={(e) => setFreeOnly(e.target.checked)}
                    className="accent-[#F59E0B]"
                  />
                  Free events only
                </label>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowAdvanced((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Advanced Filters</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${
                    showAdvanced ? 'rotate-180' : ''
                  }`}
                />
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-full border border-white/10 bg-[#1F222A] px-4 py-2 text-sm font-medium text-slate-200 hover:bg-[#272B35]"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-5 py-2 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706]"
                >
                  <Search className="h-4 w-4" />
                  Search Events
                </button>
              </div>
            </div>
          </form>
        </section>

        {confirmationMessage && (
          <div className="flex items-center gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm font-medium text-[#10B981]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{confirmationMessage}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        {recommendedEvents.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">
                Recommended for You
              </h2>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className="text-xs font-semibold text-amber-400 hover:text-amber-300"
              >
                View all →
              </button>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {recommendedEvents.map((event) => (
                <EventCard
                  key={`rec-${event.id}`}
                  event={event}
                  isFavorite={favoriteIds.includes(event.id)}
                  onToggleFavorite={toggleFavorite}
                  onBook={setSelectedEvent}
                />
              ))}
            </div>
          </section>
        )}

        <section className="space-y-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-bold text-white">Discover Events</h2>
              <p className="text-sm text-slate-400">
                Find events that match your interests.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Sort events"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="rounded-full border border-white/10 bg-[#16181D] px-4 py-2 text-xs font-semibold text-white focus:border-[#F59E0B] focus:outline-none"
              >
                <option value="recommended">Sort: Recommended</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="date_asc">Date: Soonest</option>
              </select>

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
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Loading upcoming events...
            </div>
          ) : displayedEvents.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-white/15 bg-[#16181D] py-12 text-center text-sm text-slate-400">
              No upcoming events match your search.
            </div>
          ) : viewMode === 'map' ? (
            <EventMap
              events={displayedEvents}
              onSelectEvent={setSelectedEvent}
            />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {displayedEvents.map((event) => (
                <EventCard
                  key={event.id}
                  event={event}
                  isFavorite={favoriteIds.includes(event.id)}
                  onToggleFavorite={toggleFavorite}
                  onBook={setSelectedEvent}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onProceedToPay={(ev, count) => {
          setSelectedEvent(null);
          setCheckoutData({ event: ev, tickets: count });
        }}
      />

      <PaymentGatewayModal
        isOpen={Boolean(checkoutData)}
        event={checkoutData?.event}
        tickets={checkoutData?.tickets || 1}
        onClose={() => setCheckoutData(null)}
        onBookingConfirmed={handleBooked}
      />
    </div>
  );
}
