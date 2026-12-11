import { apiRequest } from './client';

export function bookEventTickets(eventId, tickets) {
  return apiRequest(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

export function fetchMyBookings() {
  return apiRequest('/api/bookings/me');
}

export function cancelBooking(bookingId) {
  return apiRequest(`/api/bookings/${bookingId}`, {
    method: 'DELETE',
  });
}

export function fetchAllBookings(filters = {}) {
  const params = new URLSearchParams();
  if (filters.event_id !== undefined && filters.event_id !== null && String(filters.event_id).trim() !== '') {
    params.set('event_id', String(filters.event_id).trim());
  }
  if (filters.status !== undefined && filters.status !== null && String(filters.status).trim() !== '') {
    params.set('status', String(filters.status).trim());
  }
  const query = params.toString();
  return apiRequest(query ? `/api/bookings?${query}` : '/api/bookings');
}
