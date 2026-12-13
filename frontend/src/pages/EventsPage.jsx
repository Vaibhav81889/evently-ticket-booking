import { useEffect, useState } from 'react';
import { CheckCircle2, Search, Sparkles } from 'lucide-react';
import { fetchEvents, searchEvents } from '../api/events';
import Navbar from '../components/Navbar';
import EventCard from '../components/EventCard';
import BookingModal from '../components/BookingModal';

const EMPTY_FILTERS = {
  name: '',
  venue: '',
  category: '',
  date_from: '',
  date_to: '',
  min_price: '',
  max_price: '',
};

const CATEGORY_PILLS = [
  { key: '', label: 'All Events' },
  { key: 'concert', label: 'Concerts' },
  { key: 'conference', label: 'Conference' },
  { key: 'sports', label: 'Sports' },
  { key: 'theatre', label: 'Theatre' },
];

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedEvent, setSelectedEvent] = useState(null);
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
    await runSearch(filters);
  };

  const handleCategoryPill = async (categoryKey) => {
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
    setConfirmationMessage('');
    loadUpcomingEvents();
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
    setSelectedEvent(null);
    setConfirmationMessage(
      `Booking confirmed! ${booking.tickets} ticket(s) reserved for ₹${Number(
        booking.total_price
      ).toFixed(2)}.`
    );
  };

  return (
    <div className="min-h-screen bg-[#0B0914] text-white">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <section className="relative mb-8 overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#131126] via-[#2E1065]/70 to-[#131126] p-6 shadow-xl sm:p-10">
          <div className="pointer-events-none absolute -right-12 -top-12 h-64 w-64 rounded-full bg-[#7C3AED]/25 blur-3xl" />
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A78BFA]">
              <Sparkles className="h-3.5 w-3.5" />
              DISCOVER • BOOK • EXPERIENCE
            </span>
            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Discover Events Near You
            </h1>
            <p className="mt-2 text-sm text-slate-300 sm:text-base">
              Concerts, conferences, sports, theatre and more — all in one place.
            </p>
          </div>
        </section>

        <section className="mb-5 flex flex-wrap items-center gap-2">
          {CATEGORY_PILLS.map((pill) => {
            const isActive = filters.category === pill.key;
            return (
              <button
                key={pill.label}
                type="button"
                onClick={() => handleCategoryPill(pill.key)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
                  isActive
                    ? 'bg-[#7C3AED] text-white shadow-lg shadow-[#7C3AED]/30'
                    : 'border border-white/10 bg-[#131126] text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </section>

        <section className="mb-6 rounded-2xl border border-white/10 bg-[#131126] p-5 shadow-xl">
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
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none"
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
                  placeholder="Search by venue..."
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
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
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none"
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
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#1B1834] px-3 py-2 text-sm text-white placeholder:text-slate-400 focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap gap-4">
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
                    className="mt-1 rounded-xl border border-white/10 bg-[#1B1834] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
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
                    className="mt-1 rounded-xl border border-white/10 bg-[#1B1834] px-3 py-2 text-sm text-white focus:border-[#7C3AED] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-white/10"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED] px-5 py-2 text-sm font-semibold text-white transition hover:bg-[#6D28D9]"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>
            </div>
          </form>
        </section>

        {confirmationMessage && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-[#10B981]/30 bg-[#10B981]/10 px-4 py-3 text-sm font-medium text-[#10B981]">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{confirmationMessage}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-400">
            Loading upcoming events...
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-white/15 bg-[#131126] py-12 text-center text-sm text-slate-400">
            No upcoming events match your search.
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={setSelectedEvent}
              />
            ))}
          </section>
        )}
      </main>

      <BookingModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
    </div>
  );
}
