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
