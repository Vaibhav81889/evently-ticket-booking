import { useState } from 'react';
import { Clock, Heart, MapPin } from 'lucide-react';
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

export default function EventCard({
  event,
  onBook,
  isFavorite,
  onToggleFavorite,
}) {
  const [localFavorite, setLocalFavorite] = useState(false);
  const favorited = isFavorite !== undefined ? isFavorite : localFavorite;

  const isSoldOut = event.seats_available === 0;
  const isPast = new Date(event.date_time) <= new Date();
  const isUnavailable = isSoldOut || isPast;

  const handleFavoriteClick = () => {
    if (onToggleFavorite) {
      onToggleFavorite(event.id);
    } else {
      setLocalFavorite((prev) => !prev);
    }
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#16181D] transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/40">
      <div className="relative aspect-video overflow-hidden bg-[#1F222A]">
        <img
          src={getEventImage(event)}
          alt={event.name}
          onError={(e) => {
            e.currentTarget.src = getEventImage({ category: event.category });
          }}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0F12]/90 via-transparent to-transparent" />

        <span className="absolute left-3 top-3 rounded-xl bg-[#0E0F12]/85 px-2.5 py-1 text-xs font-bold text-white backdrop-blur-sm">
          {formatShortBadgeDate(event.date_time)}
        </span>

        <span
          className={`absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold backdrop-blur-sm ${
            isSoldOut
              ? 'bg-[#EF4444]/90 text-white'
              : 'bg-[#0E0F12]/85 text-[#10B981]'
          }`}
        >
          {!isSoldOut && (
            <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
          )}
          {isSoldOut ? 'Sold Out' : `${event.seats_available} seats left`}
        </span>
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-400">
                {event.category}
              </span>
              <span className="rounded-md bg-[#1F222A] px-2 py-0.5 font-mono text-[11px] font-medium text-slate-300">
                {event.event_code}
              </span>
            </div>

            <button
              type="button"
              aria-label={favorited ? 'Unsave event' : 'Save event'}
              onClick={handleFavoriteClick}
              className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-[#1F222A] px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:bg-[#272B35]"
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  favorited ? 'fill-rose-500 text-rose-500' : 'text-slate-300'
                }`}
              />
              <span>{favorited ? 'Saved' : 'Save'}</span>
            </button>
          </div>

          <h3 className="mt-3 line-clamp-1 text-base font-bold text-white">
            {event.name}
          </h3>

          <div className="mt-2 space-y-1 text-xs text-slate-400">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{formatEventDate(event.date_time)} onwards</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
          <div>
            <span className="text-[11px] font-medium text-slate-400">
              Starting from
            </span>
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
            className="rounded-full bg-[#F59E0B] px-4 py-2 text-xs font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:cursor-not-allowed disabled:bg-white/10 disabled:text-slate-400"
          >
            {isSoldOut ? 'Sold Out' : isPast ? 'Event Started' : 'Book Now'}
          </button>
        </div>
      </div>
    </article>
  );
}
