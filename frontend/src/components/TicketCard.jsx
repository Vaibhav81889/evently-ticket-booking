import { CalendarDays, MapPin, Ticket } from 'lucide-react';
import { formatEventDate } from './EventCard';
import { getEventImage } from '../utils/eventImages';

export default function TicketCard({
  booking,
  selected,
  onSelect,
  onCancel,
  cancelling,
}) {
  const isConfirmed = booking.status === 'confirmed';
  const isUpcoming = new Date(booking.event.date_time) > new Date();
  const canCancel = isConfirmed && isUpcoming;

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-white p-5 shadow-sm transition ${
        selected
          ? 'border-[#5145F5] ring-2 ring-[#5145F5]/15'
          : 'border-slate-200/80 hover:border-slate-300'
      }`}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="hidden h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-slate-100 sm:block">
            <img
              src={getEventImage(booking.event)}
              alt={booking.event.name}
              onError={(e) => {
                e.currentTarget.src = getEventImage({
                  category: booking.event.category,
                });
              }}
              className="h-full w-full object-cover"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                {booking.event.event_code}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  isConfirmed
                    ? 'bg-[#12B981]/10 text-[#12B981]'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {booking.status}
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-900">
              {booking.event.name}
            </h3>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                {booking.event.venue}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-slate-400" />
                {formatEventDate(booking.event.date_time)}
              </span>
            </div>

            <p className="text-[11px] text-slate-400">
              Booked {formatEventDate(booking.booked_at)}
            </p>
          </div>
        </div>

        <div className="flex flex-row items-center justify-between gap-3 border-t border-dashed border-slate-200 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <Ticket className="h-3.5 w-3.5 text-[#5145F5]" />
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
            </p>
            <p className="text-lg font-bold text-slate-900">
              ₹{Number(booking.total_price).toFixed(2)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(booking)}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                View Ticket
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => onCancel(booking.id)}
                className="rounded-xl border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
              >
                {cancelling ? 'Cancelling...' : 'Cancel Booking'}
              </button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
