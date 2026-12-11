import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { formatEventDate } from './EventCard';

export default function TicketCard({ booking, onCancel, cancelling }) {
  const isConfirmed = booking.status === 'confirmed';
  const isUpcoming = new Date(booking.event.date_time) > new Date();
  const canCancel = isConfirmed && isUpcoming;

  return (
    <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
              {booking.event.event_code}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                isConfirmed
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {booking.status}
            </span>
          </div>

          <h3 className="text-lg font-bold text-slate-900">
            {booking.event.name}
          </h3>

          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              {booking.event.venue}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              {formatEventDate(booking.event.date_time)}
            </span>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <p className="inline-flex items-center gap-1 text-sm font-medium text-slate-700">
            <Ticket className="h-4 w-4 text-indigo-600" />
            {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
          </p>
          <p className="mt-1 text-xl font-bold text-slate-900">
            ${Number(booking.total_price).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-slate-200 bg-slate-50/70 px-5 py-3">
        <span className="text-xs text-slate-500">
          Booked {formatEventDate(booking.booked_at)}
        </span>

        {canCancel && (
          <button
            type="button"
            disabled={cancelling}
            onClick={() => onCancel(booking.id)}
            className="rounded-xl border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
          >
            {cancelling ? 'Cancelling...' : 'Cancel Booking'}
          </button>
        )}
      </div>
    </article>
  );
}
