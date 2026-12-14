import { useState } from 'react';
import { X } from 'lucide-react';

function toDateTimeLocal(isoString) {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate()
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export default function EventFormModal({ initialEvent, onClose, onSave }) {
  const isEditing = Boolean(initialEvent);
  const [form, setForm] = useState({
    event_code: initialEvent?.event_code || '',
    name: initialEvent?.name || '',
    venue: initialEvent?.venue || '',
    category: initialEvent?.category || '',
    date_time: initialEvent ? toDateTimeLocal(initialEvent.date_time) : '',
    ticket_price: initialEvent?.ticket_price ?? '',
    seats_available: initialEvent?.seats_available ?? '',
    image_url: initialEvent?.image_url || '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        event_code: form.event_code.trim(),
        name: form.name.trim(),
        venue: form.venue.trim(),
        category: form.category.trim().toLowerCase(),
        date_time: new Date(form.date_time).toISOString(),
        ticket_price: String(form.ticket_price),
        seats_available: Number.parseInt(form.seats_available, 10),
        image_url: form.image_url.trim() || null,
      };
      await onSave(payload);
    } catch (err) {
      setError(err.message || 'Unable to save event.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="event-form-title"
        className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#16181D] p-6 text-white shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <h2 id="event-form-title" className="text-xl font-bold text-white">
            {isEditing ? 'Edit Event' : 'Create Event'}
          </h2>
          <button
            type="button"
            aria-label="Close event modal"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="event-code"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
              >
                Event Code
              </label>
              <input
                id="event-code"
                type="text"
                required
                value={form.event_code}
                onChange={handleChange('event_code')}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="event-category"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
              >
                Category
              </label>
              <input
                id="event-category"
                type="text"
                required
                value={form.category}
                onChange={handleChange('category')}
                placeholder="concert, conference..."
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="event-name"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
            >
              Event Name
            </label>
            <input
              id="event-name"
              type="text"
              required
              value={form.name}
              onChange={handleChange('name')}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="event-venue"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
            >
              Venue
            </label>
            <input
              id="event-venue"
              type="text"
              required
              value={form.venue}
              onChange={handleChange('venue')}
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="event-date"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
              >
                Date &amp; Time
              </label>
              <input
                id="event-date"
                type="datetime-local"
                required
                value={form.date_time}
                onChange={handleChange('date_time')}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="event-price"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
              >
                Ticket Price
              </label>
              <input
                id="event-price"
                type="number"
                min="0"
                step="0.01"
                required
                value={form.ticket_price}
                onChange={handleChange('ticket_price')}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="event-seats"
                className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
              >
                Seats Available
              </label>
              <input
                id="event-seats"
                type="number"
                min="0"
                step="1"
                required
                value={form.seats_available}
                onChange={handleChange('seats_available')}
                className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white focus:border-[#F59E0B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="event-image-url"
              className="block text-xs font-semibold uppercase tracking-wide text-slate-400"
            >
              Image URL
            </label>
            <input
              id="event-image-url"
              type="url"
              value={form.image_url}
              onChange={handleChange('image_url')}
              placeholder="https://..."
              className="mt-1 w-full rounded-xl border border-white/10 bg-[#1F222A] px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-[#F59E0B] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border border-white/10 bg-[#1F222A] px-4 py-2 text-sm font-semibold text-slate-200 hover:bg-[#272B35]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-full bg-[#F59E0B] px-5 py-2 text-sm font-bold text-[#0E0F12] hover:bg-[#D97706] disabled:opacity-50"
            >
              {submitting ? 'Saving...' : 'Save Event'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
