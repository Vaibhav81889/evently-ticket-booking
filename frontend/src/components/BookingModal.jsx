import { useState } from 'react';
import { CalendarDays, MapPin, Minus, Plus, ShieldCheck, X } from 'lucide-react';
import { formatEventDate, formatInr } from './EventCard';
import { getEventImage } from '../utils/eventImages';

export default function BookingModal({ event, onClose, onProceedToPay }) {
  const [tickets, setTickets] = useState(1);

  if (!event) return null;

  const maxAllowed = Math.min(event.seats_available, 10);
  const unitPrice = Number(event.ticket_price);
  const totalPrice = (unitPrice * tickets).toFixed(2);
  const remainingRatio = Math.min(
    100,
    Math.max(6, Math.round((event.seats_available / 100) * 100))
  );

  const handleTicketInput = (e) => {
    const parsed = Number.parseInt(e.target.value, 10);
    if (Number.isNaN(parsed)) {
      setTickets(1);
      return;
    }
    setTickets(Math.min(maxAllowed, Math.max(1, parsed)));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-white/10 bg-[#16181D] text-white shadow-2xl"
      >
        <div className="grid md:grid-cols-5">
          <div className="flex flex-col justify-between bg-[#0E0F12] p-6 md:col-span-2">
            <div>
              <div className="relative flex aspect-video items-end overflow-hidden rounded-xl bg-[#1F222A] p-3">
                <img
                  src={getEventImage(event)}
                  alt={event.name}
                  onError={(e) => {
                    e.currentTarget.src = getEventImage({ category: event.category });
                  }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0E0F12]/85 via-transparent to-transparent" />
                <span className="relative z-10 rounded-md bg-white/15 px-2 py-0.5 font-mono text-xs text-white backdrop-blur-sm">
                  {event.event_code}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-300">
                <p className="flex items-center gap-1.5 text-slate-200">
                  <CalendarDays className="h-3.5 w-3.5 text-amber-400" />
                  <span>{formatEventDate(event.date_time)}</span>
                </p>
                <p className="flex items-center gap-1.5 text-slate-200">
                  <MapPin className="h-3.5 w-3.5 text-amber-400" />
                  <span>{event.venue}</span>
                </p>
              </div>
            </div>

            <div className="mt-6">
              <div className="flex justify-between text-xs font-medium text-slate-300">
                <span>Availability</span>
                <span>{event.seats_available} seats available</span>
              </div>
              <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-[#10B981]"
                  style={{ width: `${remainingRatio}%` }}
                />
              </div>
            </div>
          </div>

          <div className="p-6 md:col-span-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-amber-400">
                  {event.category}
                </span>
                <h2
                  id="booking-modal-title"
                  className="mt-2 text-xl font-bold text-white"
                >
                  {event.name}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {event.venue} • {formatEventDate(event.date_time)}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close booking modal"
                onClick={onClose}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl bg-[#10B981]/15 px-3.5 py-2 text-xs font-semibold text-[#10B981]">
              <span>{event.seats_available} seats available</span>
              <span>{formatInr(unitPrice)} INR / ticket</span>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#1F222A] p-3.5">
              <div>
                <label
                  htmlFor="booking-ticket-count"
                  className="text-sm font-semibold text-white"
                >
                  Number of Tickets
                </label>
                <p className="text-xs text-slate-400">
                  {unitPrice.toFixed(2)} each (max {maxAllowed})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Decrease tickets"
                  disabled={tickets <= 1}
                  onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#16181D] text-white hover:bg-[#272B35] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <input
                  id="booking-ticket-count"
                  type="number"
                  min={1}
                  max={maxAllowed}
                  value={tickets}
                  onChange={handleTicketInput}
                  className="w-12 rounded-lg border border-white/10 bg-[#16181D] py-1 text-center text-sm font-bold text-white"
                />
                <button
                  type="button"
                  aria-label="Increase tickets"
                  disabled={tickets >= maxAllowed}
                  onClick={() =>
                    setTickets((prev) => Math.min(maxAllowed, prev + 1))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#16181D] text-white hover:bg-[#272B35] disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-4">
              <span className="text-sm font-medium text-slate-300">Subtotal</span>
              <span className="text-2xl font-bold text-white">₹{totalPrice}</span>
            </div>

            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 rounded-full border border-white/10 bg-[#1F222A] px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-[#272B35]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={event.seats_available === 0}
                onClick={() => onProceedToPay(event, tickets)}
                className="flex-1 rounded-full bg-[#F59E0B] px-4 py-2.5 text-sm font-bold text-[#0E0F12] transition hover:bg-[#D97706] disabled:opacity-50"
              >
                {`Proceed to Pay ₹${totalPrice}`}
              </button>
            </div>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
              <span>Bank offers &amp; UPI cashback available at checkout</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
