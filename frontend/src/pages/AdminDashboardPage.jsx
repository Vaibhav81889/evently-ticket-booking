import { useEffect, useState } from 'react';
import { CalendarDays, Plus, Ticket, Users } from 'lucide-react';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchEvents,
  updateEvent,
} from '../api/events';
import { fetchAllBookings } from '../api/bookings';
import Navbar from '../components/Navbar';
import { formatEventDate } from '../components/EventCard';
import EventFormModal from '../components/EventFormModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';

export default function AdminDashboardPage() {
  const [events, setEvents] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [deletingEvent, setDeletingEvent] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [seatsEventId, setSeatsEventId] = useState(null);
  const [additionalSeats, setAdditionalSeats] = useState('10');

  const [bookingFilters, setBookingFilters] = useState({
    event_id: '',
    status: '',
  });

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [eventsData, bookingsData] = await Promise.all([
          fetchEvents(),
          fetchAllBookings(),
        ]);
        if (active) {
          setEvents(eventsData);
          setBookings(bookingsData);
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load admin dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const handleSaveEvent = async (payload) => {
    if (editingEvent) {
      const updated = await updateEvent(editingEvent.id, payload);
      setEvents((prev) =>
        prev.map((ev) => (ev.id === editingEvent.id ? updated : ev))
      );
    } else {
      const created = await createEvent(payload);
      setEvents((prev) => [...prev, created]);
    }
    setFormModalOpen(false);
    setEditingEvent(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingEvent) return;
    setDeleting(true);
    try {
      await deleteEvent(deletingEvent.id);
      setEvents((prev) => prev.filter((ev) => ev.id !== deletingEvent.id));
      setDeletingEvent(null);
    } catch (err) {
      setError(err.message || 'Failed to delete event.');
    } finally {
      setDeleting(false);
    }
  };

  const handleAddSeatsSubmit = async (e, eventId) => {
    e.preventDefault();
    const count = Number.parseInt(additionalSeats, 10);
    if (!Number.isInteger(count) || count < 1) return;
    try {
      const updated = await addEventSeats(eventId, count);
      setEvents((prev) =>
        prev.map((ev) => (ev.id === eventId ? updated : ev))
      );
      setSeatsEventId(null);
      setAdditionalSeats('10');
    } catch (err) {
      setError(err.message || 'Failed to add seats.');
    }
  };

  const handleFilterBookings = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const filtered = await fetchAllBookings(bookingFilters);
      setBookings(filtered);
    } catch (err) {
      setError(err.message || 'Failed to filter bookings.');
    }
  };

  const totalSeats = events.reduce((sum, ev) => sum + ev.seats_available, 0);
  const confirmedRevenue = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + Number(b.total_price), 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Admin Console</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage upcoming events, seat inventory, and platform bookings.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingEvent(null);
              setFormModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </button>
        </div>

        <section className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <CalendarDays className="h-4 w-4 text-indigo-600" />
              Upcoming Events
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">{events.length}</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Ticket className="h-4 w-4 text-emerald-600" />
              Available Seats
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {`${totalSeats} seats`}
            </p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <Users className="h-4 w-4 text-violet-600" />
              Confirmed Revenue
            </div>
            <p className="mt-2 text-2xl font-bold text-slate-900">
              {`USD ${confirmedRevenue.toFixed(2)}`}
            </p>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading admin console...
          </div>
        ) : (
          <>
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="border-b border-slate-200 px-5 py-4">
                <h2 className="text-base font-bold text-slate-900">Events</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Code</th>
                      <th className="px-5 py-3">Event</th>
                      <th className="px-5 py-3">Date</th>
                      <th className="px-5 py-3">Price</th>
                      <th className="px-5 py-3">Seats</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {events.map((event) => (
                      <tr key={event.id} className="hover:bg-slate-50/70">
                        <td className="px-5 py-3.5 font-mono text-xs font-medium text-slate-700">
                          {event.event_code}
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-semibold text-slate-900">{event.name}</p>
                          <p className="text-xs text-slate-500">
                            {event.venue} • {event.category}
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-slate-600">
                          {formatEventDate(event.date_time)}
                        </td>
                        <td className="px-5 py-3.5 font-medium text-slate-900">
                          ${Number(event.ticket_price).toFixed(2)}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                          {event.seats_available}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="flex flex-wrap justify-end gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setSeatsEventId(
                                  seatsEventId === event.id ? null : event.id
                                )
                              }
                              className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                            >
                              + Seats
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingEvent(event);
                                setFormModalOpen(true);
                              }}
                              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingEvent(event)}
                              className="rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                            >
                              Delete
                            </button>
                          </div>

                          {seatsEventId === event.id && (
                            <form
                              onSubmit={(e) => handleAddSeatsSubmit(e, event.id)}
                              className="mt-2 flex items-center justify-end gap-2"
                            >
                              <label
                                htmlFor={`additional-seats-${event.id}`}
                                className="sr-only"
                              >
                                Additional Seats
                              </label>
                              <input
                                id={`additional-seats-${event.id}`}
                                type="number"
                                min="1"
                                step="1"
                                value={additionalSeats}
                                onChange={(e) => setAdditionalSeats(e.target.value)}
                                className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                              />
                              <button
                                type="submit"
                                className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-indigo-700"
                              >
                                Add Seats
                              </button>
                            </form>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center">
                <h2 className="text-base font-bold text-slate-900">
                  All Bookings
                </h2>

                <form
                  onSubmit={handleFilterBookings}
                  className="flex flex-wrap items-center gap-2"
                >
                  <select
                    aria-label="Filter by Event"
                    value={bookingFilters.event_id}
                    onChange={(e) =>
                      setBookingFilters((prev) => ({
                        ...prev,
                        event_id: e.target.value,
                      }))
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <option value="">All Events</option>
                    {events.map((ev) => (
                      <option key={ev.id} value={String(ev.id)}>
                        {ev.name} ({ev.event_code})
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by Status"
                    value={bookingFilters.status}
                    onChange={(e) =>
                      setBookingFilters((prev) => ({
                        ...prev,
                        status: e.target.value,
                      }))
                    }
                    className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                  >
                    <option value="">All Statuses</option>
                    <option value="confirmed">confirmed</option>
                    <option value="cancelled">cancelled</option>
                  </select>

                  <button
                    type="submit"
                    className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Apply Filters
                  </button>
                </form>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3">User</th>
                      <th className="px-5 py-3">Event</th>
                      <th className="px-5 py-3">Tickets</th>
                      <th className="px-5 py-3">Total</th>
                      <th className="px-5 py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((booking) => (
                      <tr key={booking.id}>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-900">
                            {booking.user?.name}
                          </p>
                          <p className="text-xs text-slate-500">
                            {booking.user?.email}
                          </p>
                        </td>
                        <td className="px-5 py-3.5">
                          <p className="font-medium text-slate-900">
                            {booking.event?.name} ({booking.event?.event_code})
                          </p>
                        </td>
                        <td className="px-5 py-3.5 text-slate-700">
                          {booking.tickets}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                          ${Number(booking.total_price).toFixed(2)}
                        </td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                              booking.status === 'confirmed'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {booking.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </main>

      {formModalOpen && (
        <EventFormModal
          initialEvent={editingEvent}
          onClose={() => {
            setFormModalOpen(false);
            setEditingEvent(null);
          }}
          onSave={handleSaveEvent}
        />
      )}

      <DeleteConfirmModal
        event={deletingEvent}
        onCancel={() => setDeletingEvent(null)}
        onConfirm={handleConfirmDelete}
        deleting={deleting}
      />
    </div>
  );
}
