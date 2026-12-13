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
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#131126] transition-all duration-300 hover:-translate-y-1 hover:border-[#7C3AED]/50">
      <div className="relative aspect-video overflow-hidden bg-[#1B1834]">
        <img
          src={getEventImage(event)}
          alt={event.name}
          onError={(e) => {
            e.currentTarget.src = getEventImage({ category: event.category });
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0914]/90 via-transparent to-transparent" />

        <span className="absolute left-3 top-3 rounded-xl bg-[#0B0914]/80 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
          {formatShortBadgeDate(event.date_time)}
        </span>

        <div className="absolute right-3 top-3 flex items-center gap-2">
          <span className="rounded-full bg-[#7C3AED] px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-white shadow-sm">
            {event.category}
          </span>
          <button
            type="button"
            aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            onClick={() => setWishlisted((prev) => !prev)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B0914]/70 text-white backdrop-blur-sm transition hover:scale-110"
          >
            <Heart
              className={`h-4 w-4 ${
                wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-200'
              }`}
            />
          </button>
        </div>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-[#1B1834] px-2 py-0.5 font-mono text-xs font-medium text-[#A78BFA]">
              {event.event_code}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isSoldOut
                  ? 'bg-rose-500/15 text-rose-300'
                  : 'bg-[#10B981]/15 text-[#10B981]'
              }`}
            >
              {!isSoldOut && (
                <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              )}
              {isSoldOut ? 'Sold Out' : `${event.seats_available} seats left`}
            </span>
          </div>

          <h3 className="mt-3 line-clamp-1 text-base font-bold text-white">
            {event.name}
          </h3>

          <div className="mt-2 space-y-1 text-xs text-slate-400">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5 shrink-0 text-[#A78BFA]" />
              <span>{formatEventDate(event.date_time)}</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <span className="text-[11px] font-medium text-slate-400">From</span>
            <p className="text-base font-bold text-white">
              ₹{formatInr(event.ticket_price)}
            </p>
          </div>

          <button
            type="button"
            aria-label={
              isSoldOut ? 'Sold Out' : isPast ? 'Event Started' : 'Book Tickets'
            }
            disabled={isUnavailable}
            onClick={() => onBook(event)}
            className="rounded-full bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#6D28D9] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-400"
          >
            {isSoldOut ? 'Sold Out' : isPast ? 'Event Started' : 'Get Tickets'}
          </button>
        </div>
      </div>
    </article>
  );
}
