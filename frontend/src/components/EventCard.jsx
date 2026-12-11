import { CalendarDays, MapPin, Mic2, Music, Theater, Trophy } from 'lucide-react';

const CATEGORY_STYLES = {
  concert: {
    gradient: 'from-indigo-500 via-purple-500 to-fuchsia-500',
    Icon: Music,
  },
  conference: {
    gradient: 'from-sky-500 via-blue-600 to-indigo-600',
    Icon: Mic2,
  },
  sports: {
    gradient: 'from-emerald-500 via-teal-500 to-cyan-600',
    Icon: Trophy,
  },
  theatre: {
    gradient: 'from-rose-500 via-pink-500 to-amber-500',
    Icon: Theater,
  },
};

export function formatEventDate(isoString) {
  return new Date(isoString).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function EventCard({ event, onBook }) {
  const style = CATEGORY_STYLES[event.category] || {
    gradient: 'from-slate-600 to-slate-800',
    Icon: CalendarDays,
  };
  const { Icon } = style;
  const isSoldOut = event.seats_available === 0;
  const isPast = new Date(event.date_time) <= new Date();
  const isUnavailable = isSoldOut || isPast;

  return (
    <article className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:shadow-md">
      <div
        className={`flex h-28 items-end justify-between bg-gradient-to-r ${style.gradient} p-4 text-white`}
      >
        <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wide backdrop-blur-sm">
          {event.category}
        </span>
        <Icon className="h-7 w-7 opacity-90" />
      </div>

      <div className="flex flex-1 flex-col justify-between p-5">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
              {event.event_code}
            </span>
            <span
              className={`text-xs font-semibold ${
                isSoldOut ? 'text-rose-600' : 'text-emerald-600'
              }`}
            >
              {isSoldOut ? 'Sold Out' : `${event.seats_available} seats left`}
            </span>
          </div>

          <h3 className="mt-3 text-lg font-bold text-slate-900">{event.name}</h3>

          <div className="mt-2 space-y-1 text-sm text-slate-600">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-slate-400" />
              <span>{event.venue}</span>
            </p>
            <p className="flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4 text-slate-400" />
              <span>{formatEventDate(event.date_time)}</span>
            </p>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <div>
            <span className="text-xs text-slate-500">Price</span>
            <p className="text-lg font-bold text-slate-900">
              ${Number(event.ticket_price).toFixed(2)}
            </p>
          </div>

          <button
            type="button"
            disabled={isUnavailable}
            onClick={() => onBook(event)}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
          >
            {isSoldOut ? 'Sold Out' : isPast ? 'Event Started' : 'Book Tickets'}
          </button>
        </div>
      </div>
    </article>
  );
}
