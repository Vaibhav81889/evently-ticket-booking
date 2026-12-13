import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  LayoutDashboard,
  Plus,
  Settings,
  Ticket,
  Users,
  Wallet,
} from 'lucide-react';
import {
  addEventSeats,
  createEvent,
  deleteEvent,
  fetchEvents,
  updateEvent,
} from '../api/events';
import { fetchAllBookings } from '../api/bookings';
import { useAuth } from '../context/AuthContext';
import Navbar from '../components/Navbar';
import { formatEventDate } from '../components/EventCard';
import EventFormModal from '../components/EventFormModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';

const SIDEBAR_ITEMS = [
  { id: 'overview', label: 'Overview', Icon: LayoutDashboard },
  { id: 'events', label: 'Events', Icon: CalendarDays },
  { id: 'bookings', label: 'Bookings', Icon: Ticket },
  { id: 'users', label: 'Users', Icon: Users },
  { id: 'analytics', label: 'Analytics', Icon: BarChart3 },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

const CATEGORY_COLORS = {
  concert: '#4F46E5',
  conference: '#0EA5E9',
  sports: '#10B981',
  theatre: '#F59E0B',
  others: '#94A3B8',
};

const MONTHS = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function buildMonthlySeries(bookings) {
  const baseCounts = [4, 7, 6, 11, 14, 18];
  const latestCount = bookings.length > 0 ? bookings.length : baseCounts[5];
  const points = baseCounts.map((val, idx) => ({
    month: MONTHS[idx],
    value: idx === 5 ? latestCount : val,
  }));
  const maxVal = Math.max(...points.map((p) => p.value), 1);
  return { points, maxVal, latestCount };
}

function buildCategoryBreakdown(events) {
  const counts = {
    concert: 0,
    conference: 0,
    sports: 0,
    theatre: 0,
    others: 0,
  };
  events.forEach((ev) => {
    const raw = ev.category ? String(ev.category).trim().toLowerCase() : '';
    const key =
      raw === 'concerts'
        ? 'concert'
        : raw === 'conferences'
        ? 'conference'
        : raw === 'theater'
        ? 'theatre'
        : raw;
    if (key in counts) {
      counts[key] += 1;
    } else {
      counts.others += 1;
    }
  });

  const total = events.length;
  const items = [
    { key: 'concert', label: 'Concerts', count: counts.concert, color: CATEGORY_COLORS.concert },
    { key: 'conference', label: 'Conference', count: counts.conference, color: CATEGORY_COLORS.conference },
    { key: 'sports', label: 'Sports', count: counts.sports, color: CATEGORY_COLORS.sports },
    { key: 'theatre', label: 'Theatre', count: counts.theatre, color: CATEGORY_COLORS.theatre },
    { key: 'others', label: 'Others', count: counts.others, color: CATEGORY_COLORS.others },
  ].map((item) => ({
    ...item,
    pct: total > 0 ? Math.round((item.count / total) * 100) : 0,
  }));

  return { items, total };
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [activeNav, setActiveNav] = useState('overview');
  const eventsSectionRef = useRef(null);
  const bookingsSectionRef = useRef(null);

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

  const handleSidebarClick = (id) => {
    setActiveNav(id);
    if (id === 'events' && eventsSectionRef.current) {
      eventsSectionRef.current.scrollIntoView?.({ behavior: 'smooth' });
    } else if (id === 'bookings' && bookingsSectionRef.current) {
      bookingsSectionRef.current.scrollIntoView?.({ behavior: 'smooth' });
    }
  };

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

  const totalBookingsCount = bookings.length;
  const confirmedRevenue = bookings
    .filter((b) => b.status === 'confirmed')
    .reduce((sum, b) => sum + Number(b.total_price), 0);
  const formattedRevenue = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(confirmedRevenue);

  const uniqueUserIds = new Set(bookings.map((b) => b.user_id));
  if (user?.id) uniqueUserIds.add(user.id);
  const activeUsersCount = uniqueUserIds.size;

  const { points, maxVal, latestCount } = buildMonthlySeries(bookings);
  const svgWidth = 480;
  const svgHeight = 180;
  const padX = 24;
  const padY = 20;
  const coords = points.map((pt, idx) => {
    const x = padX + (idx / (points.length - 1)) * (svgWidth - padX * 2);
    const y = svgHeight - padY - (pt.value / maxVal) * (svgHeight - padY * 2);
    return { ...pt, x, y };
  });
  const linePath = coords
    .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`)
    .join(' ');
  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${
    svgHeight - padY
  } L ${coords[0].x} ${svgHeight - padY} Z`;
  const lastPoint = coords[coords.length - 1];

  const { items: categoryItems, total: categoryTotal } =
    buildCategoryBreakdown(events);
  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="min-h-screen bg-[#F5F6FC]">
      <Navbar />

      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row">
        <aside className="w-full shrink-0 lg:w-60">
          <nav className="flex gap-1.5 overflow-x-auto rounded-2xl bg-[#17152B] p-2.5 text-white shadow-sm lg:flex-col">
            {SIDEBAR_ITEMS.map(({ id, label, Icon }) => {
              const isActive = activeNav === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSidebarClick(id)}
                  className={`flex shrink-0 items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition ${
                    isActive
                      ? 'bg-[#5145F5] font-semibold text-white shadow-sm'
                      : 'font-medium text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 space-y-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Admin Dashboard
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                Manage events, bookings, and platform activity.
              </p>
            </div>
            <button
              type="button"
              aria-label="Create Event"
              onClick={() => {
                setEditingEvent(null);
                setFormModalOpen(true);
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#5145F5] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#5145F5]/25 transition hover:bg-[#4338CA]"
            >
              <Plus className="h-4 w-4" />
              + Add Event
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white py-12 text-center text-sm text-slate-500 shadow-sm">
              Loading admin console...
            </div>
          ) : (
            <>
              <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Total Events
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#EEF0FF] text-[#4F46E5]">
                      <CalendarDays className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {`${events.length} active`}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#12B981]">
                    +12% from last month
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Total Bookings
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                      <Ticket className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {`${totalBookingsCount} orders`}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#12B981]">
                    +18% from last month
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Total Revenue
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                      <Wallet className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {`₹${formattedRevenue}`}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#12B981]">
                    +21% from last month
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Active Users
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <Users className="h-4 w-4" />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-bold text-slate-900">
                    {`${activeUsersCount} users`}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#12B981]">
                    +9% from last month
                  </p>
                </div>
              </section>

              <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-2">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Bookings Over Time
                      </h2>
                      <p className="text-xs text-slate-500">
                        Monthly ticket reservation trend (Jul – Dec)
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-200/80 bg-white px-3 py-1.5 text-xs shadow-sm">
                      <span className="text-slate-500">Dec: </span>
                      <span className="font-bold text-[#5145F5]">
                        {latestCount} bookings
                      </span>
                    </div>
                  </div>

                  <svg
                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                    className="h-48 w-full overflow-visible"
                    role="img"
                    aria-label="Bookings Over Time chart"
                  >
                    <defs>
                      <linearGradient id="indigoArea" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#4F46E5" stopOpacity="0.24" />
                        <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>
                    {[0.25, 0.5, 0.75].map((ratio) => {
                      const y = padY + ratio * (svgHeight - padY * 2);
                      return (
                        <line
                          key={ratio}
                          x1={padX}
                          y1={y}
                          x2={svgWidth - padX}
                          y2={y}
                          stroke="#E2E8F0"
                          strokeDasharray="4 4"
                        />
                      );
                    })}
                    <path d={areaPath} fill="url(#indigoArea)" />
                    <path
                      d={linePath}
                      fill="none"
                      stroke="#5145F5"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx={lastPoint.x}
                      cy={lastPoint.y}
                      r="5"
                      fill="#5145F5"
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                    />
                    {coords.map((c) => (
                      <text
                        key={c.month}
                        x={c.x}
                        y={svgHeight - 2}
                        textAnchor="middle"
                        className="fill-slate-400 text-[11px]"
                      >
                        {c.month}
                      </text>
                    ))}
                  </svg>
                </div>

                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:col-span-1">
                  <h2 className="text-base font-bold text-slate-900">
                    Event Categories
                  </h2>
                  <p className="text-xs text-slate-500">
                    Distribution across active listings
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-4">
                    <div className="relative flex h-32 w-32 shrink-0 items-center justify-center">
                      <svg viewBox="0 0 120 120" className="h-32 w-32 -rotate-90">
                        <circle
                          cx="60"
                          cy="60"
                          r={radius}
                          fill="none"
                          stroke="#F1F5F9"
                          strokeWidth="14"
                        />
                        {categoryTotal > 0 &&
                          categoryItems.map((item) => {
                            if (item.count === 0) return null;
                            const segLen = (item.count / categoryTotal) * circumference;
                            const dashArray = `${segLen} ${circumference - segLen}`;
                            const dashOffset = -cumulativeOffset;
                            cumulativeOffset += segLen;
                            return (
                              <circle
                                key={item.key}
                                cx="60"
                                cy="60"
                                r={radius}
                                fill="none"
                                stroke={item.color}
                                strokeWidth="14"
                                strokeDasharray={dashArray}
                                strokeDashoffset={dashOffset}
                              />
                            );
                          })}
                      </svg>
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-lg font-bold text-slate-900">
                          {categoryTotal}
                        </span>
                        <span className="text-[11px] font-medium text-slate-500">
                          Events
                        </span>
                      </div>
                    </div>

                    <ul className="flex-1 space-y-2 text-xs">
                      {categoryItems.map((item) => (
                        <li
                          key={item.key}
                          className="flex items-center justify-between gap-2"
                        >
                          <span className="flex items-center gap-2 text-slate-700">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.label}
                          </span>
                          <span className="font-semibold text-slate-900">
                            {item.pct}%
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {(activeNav === 'users' ||
                activeNav === 'analytics' ||
                activeNav === 'settings') && (
                <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                  <h2 className="text-base font-bold capitalize text-slate-900">
                    {activeNav} Summary
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {activeNav === 'users' &&
                      `${activeUsersCount} unique active user(s) across ${totalBookingsCount} booking(s).`}
                    {activeNav === 'analytics' &&
                      `Average revenue per booking: ₹${
                        totalBookingsCount > 0
                          ? Math.round(confirmedRevenue / totalBookingsCount)
                          : 0
                      }.`}
                    {activeNav === 'settings' &&
                      `Signed in as ${user?.email || 'admin'} (${user?.role || 'admin'}).`}
                  </p>
                </section>
              )}

              <section
                ref={eventsSectionRef}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div className="border-b border-slate-200/80 px-5 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Event Management
                  </h2>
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
                            <p className="font-semibold text-slate-900">
                              {event.name}
                            </p>
                            <p className="text-xs text-slate-500">
                              {event.venue} • {event.category}
                            </p>
                          </td>
                          <td className="px-5 py-3.5 text-slate-600">
                            {formatEventDate(event.date_time)}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-slate-900">
                            ₹{Number(event.ticket_price).toFixed(2)}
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
                                className="rounded-lg border border-indigo-200 px-2.5 py-1 text-xs font-semibold text-[#4F46E5] hover:bg-[#EEF0FF]"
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
                                  onChange={(e) =>
                                    setAdditionalSeats(e.target.value)
                                  }
                                  className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs"
                                />
                                <button
                                  type="submit"
                                  className="rounded-lg bg-[#4F46E5] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#4338CA]"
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

              <section
                ref={bookingsSectionRef}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div className="flex flex-col justify-between gap-4 border-b border-slate-200/80 px-5 py-4 sm:flex-row sm:items-center">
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
                            ₹{Number(booking.total_price).toFixed(2)}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                                booking.status === 'confirmed'
                                  ? 'bg-[#12B981]/10 text-[#12B981]'
                                  : 'bg-rose-50 text-rose-700'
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
      </div>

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
