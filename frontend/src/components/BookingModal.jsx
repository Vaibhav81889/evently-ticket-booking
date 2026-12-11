import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { bookEventTickets } from '../api/bookings';
import { formatEventDate } from './EventCard';

export default function BookingModal({ event, onClose, onBooked }) {
  const [tickets, setTickets] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!event) return null;

  const unitPrice = Number(event.ticket_price);
  const totalPrice = (unitPrice * tickets).toFixed(2);
  const remainingRatio = Math.min(
    100,
    Math.max(5, Math.round((event.seats_available / 100) * 100))
  );

  const handleConfirm = async () => {
    setError('');
    setSubmitting(true);
    try {
      const booking = await bookEventTickets(event.id, tickets);
      onBooked(booking);
    } catch (err) {
      setError(err.message || 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="booking-modal-title"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <div className="flex items-start justify-between">
          <div>
            <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-700">
              {event.event_code}
            </span>
            <h2
              id="booking-modal-title"
              className="mt-2 text-xl font-bold text-slate-900"
            >
              {event.name}
            </h2>
            <p className="text-sm text-slate-500">
              {event.venue} • {formatEventDate(event.date_time)}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close booking modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5">
          <div className="flex justify-between text-xs font-medium text-slate-600">
            <span>Availability</span>
            <span>{event.seats_available} seats left</span>
          </div>
          <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-indigo-600"
              style={{ width: `${remainingRatio}%` }}
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-200 p-3.5">
          <div>
            <p className="text-sm font-medium text-slate-800">Tickets</p>
            <p className="text-xs text-slate-500">
              {unitPrice.toFixed(2)} each
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Decrease tickets"
              disabled={tickets <= 1 || submitting}
              onClick={() => setTickets((prev) => Math.max(1, prev - 1))}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Minus className="h-4 w-4" />
            </button>
            <span className="w-6 text-center text-base font-bold text-slate-900">
              {tickets}
            </span>
            <button
              type="button"
              aria-label="Increase tickets"
              disabled={tickets >= event.seats_available || submitting}
              onClick={() =>
                setTickets((prev) => Math.min(event.seats_available, prev + 1))
              }
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-sm font-medium text-slate-600">Total Price</span>
          <span className="text-2xl font-bold text-slate-900">${totalPrice}</span>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={submitting || event.seats_available === 0}
            onClick={handleConfirm}
            className="flex-1 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Booking...' : 'Confirm Booking'}
          </button>
        </div>
      </div>
    </div>
  );
}
