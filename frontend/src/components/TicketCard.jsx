import { CalendarDays, Download, MapPin, Ticket } from 'lucide-react';
import { formatEventDate } from './EventCard';
import { getEventImage } from '../utils/eventImages';

export default function TicketCard({
  booking,
  selected,
  onSelect,
  onCancel,
  cancelling,
  onDownloadPdf,
  downloadingPdf,
}) {
  const isConfirmed = booking.status === 'confirmed';
  const isUpcoming = new Date(booking.event.date_time) > new Date();
  const canCancel = isConfirmed && isUpcoming;

  return (
    <article
      className={`overflow-hidden rounded-2xl border bg-[#16181D] p-5 text-white transition ${
        selected
          ? 'border-[#F59E0B] ring-2 ring-amber-500/25'
          : 'border-white/10 hover:border-white/20'
      }`}
    >
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="hidden h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#1F222A] sm:block">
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
              <span className="rounded-md bg-[#1F222A] px-2 py-0.5 font-mono text-xs font-medium text-amber-400">
                {booking.event.event_code}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                  isConfirmed
                    ? 'bg-[#10B981]/15 text-[#10B981]'
                    : 'bg-[#EF4444]/15 text-[#EF4444]'
                }`}
              >
                {booking.status}
              </span>
            </div>

            <h3 className="text-base font-bold text-white">
              {booking.event.name}
            </h3>

            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-amber-400" />
                {booking.event.venue}
              </span>
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-amber-400" />
                {formatEventDate(booking.event.date_time)}
              </span>
            </div>

            <p className="text-[11px] text-slate-500">
              Booked {formatEventDate(booking.booked_at)}
            </p>
          </div>
        </div>

        <div className="flex flex-row items-center justify-between gap-3 border-t border-dashed border-white/10 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
          <div className="text-left sm:text-right">
            <p className="inline-flex items-center gap-1 text-xs font-medium text-slate-300">
              <Ticket className="h-3.5 w-3.5 text-amber-400" />
              {booking.tickets} {booking.tickets === 1 ? 'ticket' : 'tickets'}
            </p>
            <p className="text-lg font-bold text-white">
              ₹{Number(booking.total_price).toFixed(2)}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {onSelect && (
              <button
                type="button"
                onClick={() => onSelect(booking)}
                className="rounded-full border border-white/10 bg-[#1F222A] px-3.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-[#272B35]"
              >
                View Ticket
              </button>
            )}

            {isConfirmed && onDownloadPdf && (
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={() => onDownloadPdf(booking)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#F59E0B] px-3.5 py-1.5 text-xs font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{downloadingPdf ? 'Generating PDF...' : 'Download PDF'}</span>
              </button>
            )}

            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={() => onCancel(booking.id)}
                className="rounded-full border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-1.5 text-xs font-semibold text-[#EF4444] transition hover:bg-[#EF4444]/20 disabled:opacity-50"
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
