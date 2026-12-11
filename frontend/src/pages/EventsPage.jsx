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

const CATEGORY_PRESETS = ['concert', 'conference', 'sports', 'theatre'];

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

  const handleSearch = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setConfirmationMessage('');
    try {
      const data = await searchEvents(filters);
      setEvents(data);
    } catch (err) {
      setError(err.message || 'Search failed.');
    } finally {
      setLoading(false);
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
          ? { ...ev, seats_available: Math.max(0, ev.seats_available - booking.tickets) }
          : ev
      )
    );
    setSelectedEvent(null);
    setConfirmationMessage(
      `Booking confirmed! ${booking.tickets} ticket(s) reserved for $${Number(
        booking.total_price
      ).toFixed(2)}.`
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <section className="mb-8 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 p-6 text-white shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wide">
                <Sparkles className="h-3.5 w-3.5" />
                Live Catalog
              </span>
              <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                Discover Upcoming Events
              </h1>
              <p className="mt-1 text-sm text-indigo-100">
                Browse concerts, conferences, sports, and theatre with instant seat reservation.
              </p>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs uppercase tracking-wide text-indigo-200">
                Available Now
              </p>
              <p className="text-2xl font-bold">{events.length}</p>
            </div>
          </div>
        </section>

        <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="filter-name"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Event Name
                </label>
                <input
                  id="filter-name"
                  type="text"
                  value={filters.name}
                  onChange={handleFilterChange('name')}
                  placeholder="Search by name..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-venue"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Venue
                </label>
                <input
                  id="filter-venue"
                  type="text"
                  value={filters.venue}
                  onChange={handleFilterChange('venue')}
                  placeholder="Search by venue..."
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-category"
                  className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                >
                  Category
                </label>
                <select
                  id="filter-category"
                  value={filters.category}
                  onChange={handleFilterChange('category')}
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">All Categories</option>
                  {CATEGORY_PRESETS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="filter-min-price"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-max-price"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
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
                    placeholder="500"
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap gap-4">
                <div>
                  <label
                    htmlFor="filter-date-from"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    From Date
                  </label>
                  <input
                    id="filter-date-from"
                    type="datetime-local"
                    value={filters.date_from}
                    onChange={handleFilterChange('date_from')}
                    className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="filter-date-to"
                    className="block text-xs font-semibold uppercase tracking-wide text-slate-600"
                  >
                    To Date
                  </label>
                  <input
                    id="filter-date-to"
                    type="datetime-local"
                    value={filters.date_to}
                    onChange={handleFilterChange('date_to')}
                    className="mt-1 rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleClear}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <Search className="h-4 w-4" />
                  Search
                </button>
              </div>
            </div>
          </form>
        </section>

        {confirmationMessage && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{confirmationMessage}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading upcoming events...
          </div>
        ) : events.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
            No upcoming events match your search.
          </div>
        ) : (
          <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
