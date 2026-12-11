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
