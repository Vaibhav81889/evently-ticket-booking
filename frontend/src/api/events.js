import { apiRequest } from './client';

export function fetchEvents() {
  return apiRequest('/api/events');
}

export function searchEvents(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      params.set(key, String(value).trim());
    }
  });
  const query = params.toString();
  return apiRequest(query ? `/api/events/search?${query}` : '/api/events/search');
}

export function createEvent(payload) {
  return apiRequest('/api/events', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateEvent(eventId, payload) {
  return apiRequest(`/api/events/${eventId}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export function deleteEvent(eventId) {
  return apiRequest(`/api/events/${eventId}`, {
    method: 'DELETE',
  });
}

export function addEventSeats(eventId, additionalSeats) {
  return apiRequest(`/api/events/${eventId}/seats`, {
    method: 'PATCH',
    body: JSON.stringify({ additional_seats: additionalSeats }),
  });
}
