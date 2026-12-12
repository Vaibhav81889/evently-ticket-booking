import { useEffect, useState } from 'react';
import { CheckCircle2, Ticket } from 'lucide-react';
import { cancelBooking, fetchMyBookings } from '../api/bookings';
import Navbar from '../components/Navbar';
import TicketCard from '../components/TicketCard';
import { formatEventDate } from '../components/EventCard';
import { getEventImage } from '../utils/eventImages';

function DeterministicQrSvg({ bookingId }) {
  const size = 7;
  const cells = [];
  let seed = bookingId * 7919 + 104729;
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      seed = (seed * 16807) % 2147483647;
      const isCorner =
        (row < 2 && col < 2) ||
        (row < 2 && col >= size - 2) ||
        (row >= size - 2 && col < 2);
      if (isCorner || seed % 2 === 0) {
        cells.push({ row, col });
      }
    }
  }

  return (
    <svg
      viewBox="0 0 70 70"
      className="mx-auto h-36 w-36 rounded-xl border border-slate-200 bg-white p-2"
      role="img"
      aria-label={`QR pass for booking ${bookingId}`}
    >
      {cells.map(({ row, col }) => (
        <rect
          key={`${row}-${col}`}
          x={col * 10 + 1}
          y={row * 10 + 1}
          width="8"
          height="8"
          rx="1.5"
          fill="#0F172A"
        />
      ))}
    </svg>
  );
}

export default function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [selectedBookingId, setSelectedBookingId] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [cancellingId, setCancellingId] = useState(null);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    let active = true;
    async function loadBookings() {
      setLoading(true);
      setError('');
      try {
        const data = await fetchMyBookings();
        if (active) {
          setBookings(data);
          if (data.length > 0) {
            setSelectedBookingId(data[0].id);
          }
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load bookings.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadBookings();
    return () => {
      active = false;
    };
  }, []);

  const handleCancel = async (bookingId) => {
    setError('');
    setFeedback('');
    setCancellingId(bookingId);
    try {
      const updated = await cancelBooking(bookingId);
      setBookings((prev) =>
        prev.map((item) =>
          item.id === bookingId ? { ...item, status: updated.status } : item
        )
      );
      setFeedback('Booking cancelled and seats restored.');
    } catch (err) {
      setError(err.message || 'Could not cancel booking.');
    } finally {
      setCancellingId(null);
    }
  };

  const confirmedCount = bookings.filter((b) => b.status === 'confirmed').length;
  const cancelledCount = bookings.filter((b) => b.status === 'cancelled').length;

  const filterTabs = [
    { key: 'all', label: `All (${bookings.length})` },
    { key: 'confirmed', label: `Confirmed (${confirmedCount})` },
    { key: 'cancelled', label: `Cancelled (${cancelledCount})` },
  ];

  const visibleBookings =
    activeTab === 'all'
      ? bookings
      : bookings.filter((b) => b.status === activeTab);

  const selectedBooking =
    visibleBookings.find((b) => b.id === selectedBookingId) ||
    visibleBookings[0] ||
    null;

  return (
    <div className="min-h-screen bg-[#F8F9FC]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              My Bookings
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              View and manage all your event bookings.
            </p>
          </div>

          <div className="inline-flex rounded-2xl border border-slate-200/80 bg-white p-1 shadow-sm">
            {filterTabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === tab.key
                    ? 'bg-[#4F46E5] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {feedback && (
          <div className="mb-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading your bookings...
          </div>
        ) : visibleBookings.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center">
            <Ticket className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm text-slate-500">
              No bookings yet. Explore upcoming events to reserve your tickets.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <section className="space-y-4 lg:col-span-2">
              {visibleBookings.map((booking) => (
                <TicketCard
                  key={booking.id}
                  booking={booking}
                  selected={selectedBooking?.id === booking.id}
                  onSelect={(b) => setSelectedBookingId(b.id)}
                  onCancel={handleCancel}
                  cancelling={cancellingId === booking.id}
                />
              ))}
            </section>

            {selectedBooking && (
              <aside className="lg:col-span-1">
                <div className="sticky top-24 overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm">
                  <div className="flex items-center justify-between bg-[#EEF0FF] px-6 py-4">
                    <div className="flex items-center gap-2 text-sm font-bold text-[#4F46E5]">
                      <Ticket className="h-4 w-4" />
                      <span>Evently Pass</span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[#4F46E5]">
                      EVT-{selectedBooking.id}
                    </span>
                  </div>

                  <div className="relative h-28 overflow-hidden bg-slate-900">
                    <img
                      src={getEventImage(selectedBooking.event)}
                      alt={`${selectedBooking.event.name} pass cover`}
                      onError={(e) => {
                        e.currentTarget.src = getEventImage({
                          category: selectedBooking.event.category,
                        });
                      }}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/60 to-transparent" />
                  </div>

                  <div className="relative border-b border-dashed border-slate-200 px-6 py-5">
                    <span className="absolute -bottom-3 -left-3 h-6 w-6 rounded-full border border-slate-200/80 bg-[#F8F9FC]" />
                    <span className="absolute -bottom-3 -right-3 h-6 w-6 rounded-full border border-slate-200/80 bg-[#F8F9FC]" />

                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Digital Entry
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-900">
                      {`${selectedBooking.event.name} • ${formatEventDate(
                        selectedBooking.event.date_time
                      )}`}
                    </p>
                  </div>

                  <div className="px-6 py-6 text-center">
                    <DeterministicQrSvg bookingId={selectedBooking.id} />
                    <p className="mt-4 text-xs font-medium text-slate-400">
                      Booking ID
                    </p>
                    <p className="font-mono text-sm font-bold text-slate-900">
                      EVT-{selectedBooking.id}
                    </p>
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
