import { useState } from 'react';
import { CalendarDays, Heart, MapPin } from 'lucide-react';
import { getEventImage } from '../utils/eventImages';

export function formatEventDate(isoString) {
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatShortBadgeDate(isoString) {
  const date = new Date(isoString);
  const month = date.toLocaleString('en-US', { month: 'short' });
  const day = date.getDate();
  return `${month} ${day}`;
}

export function formatInr(amount) {
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount));
}

export default function EventCard({ event, onBook }) {
  const [wishlisted, setWishlisted] = useState(false);
  const isSoldOut = event.seats_available === 0;
  const isPast = new Date(event.date_time) <= new Date();
  const isUnavailable = isSoldOut || isPast;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative flex h-36 items-end justify-between overflow-hidden bg-slate-900 p-4 text-white">
        <img
          src={getEventImage(event)}
          alt={event.name}
          onError={(e) => {
            e.currentTarget.src = getEventImage({ category: event.category });
          }}
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/20 to-transparent" />

        <span className="relative z-10 rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-slate-900 shadow-sm">
          {formatShortBadgeDate(event.date_time)}
        </span>

        <div className="relative z-10 flex items-center gap-2">
          <span className="rounded-full bg-white/20 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide backdrop-blur-sm">
            {event.category}
          </span>
        </div>

        <button
          type="button"
          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
          onClick={() => setWishlisted((prev) => !prev)}
          className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur-sm transition hover:bg-white/30"
        >
          <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-400 text-rose-400' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
              {event.event_code}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isSoldOut
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {isSoldOut ? 'Sold Out' : `${event.seats_available} seats left`}
            </span>
          </div>

          <h3 className="mt-3 line-clamp-1 text-base font-bold text-slate-900">
            {event.name}
          </h3>

          <div className="mt-2 space-y-1 text-xs text-slate-600">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-slate-400" />
              <span>{formatEventDate(event.date_time)}</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="text-[11px] font-medium text-slate-400">onwards</span>
            <p className="text-base font-bold text-slate-900">
              ₹{formatInr(event.ticket_price)}
            </p>
          </div>

          <button
            type="button"
            disabled={isUnavailable}
            onClick={() => onBook(event)}
            className="rounded-xl bg-[#4F46E5] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#4338CA] disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isSoldOut ? 'Sold Out' : isPast ? 'Event Started' : 'Book Tickets'}
          </button>
        </div>
      </div>
    </article>
  );
}
