import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import AdminDashboardPage from '../pages/AdminDashboardPage';

function seedAdminUser() {
  localStorage.setItem('evently_token', 'jwt-admin-token');
  localStorage.setItem(
    'evently_user',
    JSON.stringify({
      id: 99,
      name: 'Evently Admin',
      email: 'admin@example.com',
      role: 'admin',
    })
  );
}

const sampleEvents = [
  {
    id: 10,
    event_code: 'EVT-JAZZ-01',
    name: 'Midnight Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    date_time: '2027-05-15T19:30:00Z',
    ticket_price: '75.00',
    seats_available: 12,
  },
];

const sampleBookings = [
  {
    id: 501,
    user_id: 1,
    event_id: 10,
    tickets: 2,
    total_price: '150.00',
    booked_at: '2026-12-11T10:00:00Z',
    status: 'confirmed',
    user: {
      id: 1,
      name: 'Alice Smith',
      email: 'alice@example.com',
    },
    event: {
      id: 10,
      event_code: 'EVT-JAZZ-01',
      name: 'Midnight Jazz Night',
      venue: 'Blue Note Hall',
      category: 'concert',
      date_time: '2027-05-15T19:30:00Z',
    },
  },
  {
    id: 502,
    user_id: 2,
    event_id: 10,
    tickets: 1,
    total_price: '75.00',
    booked_at: '2026-12-10T10:00:00Z',
    status: 'cancelled',
    user: {
      id: 2,
      name: 'Bob Jones',
      email: 'bob@example.com',
    },
    event: {
      id: 10,
      event_code: 'EVT-JAZZ-01',
      name: 'Midnight Jazz Night',
      venue: 'Blue Note Hall',
      category: 'concert',
      date_time: '2027-05-15T19:30:00Z',
    },
  },
];

function renderAdminDashboard() {
  seedAdminUser();
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <AuthProvider>
        <AdminDashboardPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Admin Dashboard', () => {
  it('loads events and all bookings on mount and renders KPIs, event rows, and booking details', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      if (String(url).endsWith('/api/events')) {
        return { ok: true, status: 200, json: async () => sampleEvents };
      }
      if (String(url).endsWith('/api/bookings')) {
        return { ok: true, status: 200, json: async () => sampleBookings };
      }
      return { ok: false, status: 404, json: async () => ({ detail: 'Not found' }) };
    });

    renderAdminDashboard();

    expect(await screen.findByText('EVT-JAZZ-01')).toBeInTheDocument();
    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.getByText('alice@example.com')).toBeInTheDocument();
    expect(screen.getByText(/\$150\.00/)).toBeInTheDocument();
    expect(screen.getByText('Bob Jones')).toBeInTheDocument();
    expect(screen.getByText('bob@example.com')).toBeInTheDocument();

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events$/),
      expect.anything()
    );
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/bookings$/),
      expect.anything()
    );
  });

  it('creates a new event via POST /api/events and shows 409 Conflict error on duplicate code', async () => {
    const user = userEvent.setup();
    const createdEvent = {
      id: 20,
      event_code: 'EVT-NEW-99',
      name: 'AI Summit 2027',
      venue: 'Tech Arena',
      category: 'conference',
      date_time: '2027-08-10T09:00:00Z',
      ticket_price: '199.00',
      seats_available: 100,
    };

    let postCount = 0;
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, options = {}) => {
        if (String(url).endsWith('/api/events') && (!options.method || options.method === 'GET')) {
          return { ok: true, status: 200, json: async () => sampleEvents };
        }
        if (String(url).endsWith('/api/bookings')) {
          return { ok: true, status: 200, json: async () => [] };
        }
        if (String(url).endsWith('/api/events') && options.method === 'POST') {
          postCount += 1;
          if (postCount === 1) {
            return { ok: true, status: 201, json: async () => createdEvent };
          }
          return {
            ok: false,
            status: 409,
            json: async () => ({
              detail: "An event with event_code 'EVT-NEW-99' already exists.",
            }),
          };
        }
        return { ok: false, status: 404, json: async () => ({ detail: 'Not found' }) };
      });

    renderAdminDashboard();
    await screen.findByText('EVT-JAZZ-01');

    await user.click(screen.getByRole('button', { name: /create event/i }));
    const dialog = await screen.findByRole('dialog');

    await user.type(within(dialog).getByLabelText(/event code/i), 'EVT-NEW-99');
    await user.type(within(dialog).getByLabelText(/event name/i), 'AI Summit 2027');
    await user.type(within(dialog).getByLabelText(/venue/i), 'Tech Arena');
    await user.type(within(dialog).getByLabelText(/category/i), 'conference');
    await user.type(within(dialog).getByLabelText(/date/i), '2027-08-10T09:00');
    await user.type(within(dialog).getByLabelText(/ticket price/i), '199.00');
    await user.type(within(dialog).getByLabelText(/seats available/i), '100');
    await user.click(within(dialog).getByRole('button', { name: /save event/i }));

    expect(await screen.findByText('AI Summit 2027')).toBeInTheDocument();
    expect(screen.getByText('EVT-NEW-99')).toBeInTheDocument();

    // Duplicate create attempt -> 409 Conflict inside modal
    await user.click(screen.getByRole('button', { name: /create event/i }));
    const dialog2 = await screen.findByRole('dialog');
    await user.type(within(dialog2).getByLabelText(/event code/i), 'EVT-NEW-99');
    await user.type(within(dialog2).getByLabelText(/event name/i), 'Duplicate Event');
    await user.type(within(dialog2).getByLabelText(/venue/i), 'Tech Arena');
    await user.type(within(dialog2).getByLabelText(/category/i), 'conference');
    await user.type(within(dialog2).getByLabelText(/date/i), '2027-08-10T09:00');
    await user.type(within(dialog2).getByLabelText(/ticket price/i), '199.00');
    await user.type(within(dialog2).getByLabelText(/seats available/i), '100');
    await user.click(within(dialog2).getByRole('button', { name: /save event/i }));

    expect(
      await within(dialog2).findByText(/already exists/i)
    ).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events$/),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('edits an existing event via PUT and deletes an event via DELETE', async () => {
    const user = userEvent.setup();
    const updatedEvent = {
      ...sampleEvents[0],
      name: 'Midnight Jazz Gala',
      ticket_price: '95.00',
    };

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, options = {}) => {
        if (String(url).endsWith('/api/events') && (!options.method || options.method === 'GET')) {
          return { ok: true, status: 200, json: async () => sampleEvents };
        }
        if (String(url).endsWith('/api/bookings')) {
          return { ok: true, status: 200, json: async () => [] };
        }
        if (String(url).endsWith('/api/events/10') && options.method === 'PUT') {
          return { ok: true, status: 200, json: async () => updatedEvent };
        }
        if (String(url).endsWith('/api/events/10') && options.method === 'DELETE') {
          return { ok: true, status: 204, json: async () => null };
        }
        return { ok: false, status: 404, json: async () => ({ detail: 'Not found' }) };
      });

    renderAdminDashboard();
    await screen.findByText('Midnight Jazz Night');

    await user.click(screen.getByRole('button', { name: /^edit$/i }));
    const editDialog = await screen.findByRole('dialog');
    const nameInput = within(editDialog).getByLabelText(/event name/i);
    await user.clear(nameInput);
    await user.type(nameInput, 'Midnight Jazz Gala');
    await user.click(within(editDialog).getByRole('button', { name: /save event/i }));

    expect(await screen.findByText('Midnight Jazz Gala')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/10$/),
      expect.objectContaining({ method: 'PUT' })
    );

    await user.click(screen.getByRole('button', { name: /^delete$/i }));
    const confirmDialog = await screen.findByRole('dialog');
    await user.click(
      within(confirmDialog).getByRole('button', { name: /confirm delete/i })
    );

    await waitFor(() => {
      expect(screen.queryByText('Midnight Jazz Gala')).not.toBeInTheDocument();
    });
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/10$/),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('adds seats via PATCH /api/events/{id}/seats and increments seats_available', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url, options = {}) => {
        if (String(url).endsWith('/api/events') && (!options.method || options.method === 'GET')) {
          return { ok: true, status: 200, json: async () => sampleEvents };
        }
        if (String(url).endsWith('/api/bookings')) {
          return { ok: true, status: 200, json: async () => [] };
        }
        if (String(url).endsWith('/api/events/10/seats') && options.method === 'PATCH') {
          return {
            ok: true,
            status: 200,
            json: async () => ({ ...sampleEvents[0], seats_available: 37 }),
          };
        }
        return { ok: false, status: 404, json: async () => ({ detail: 'Not found' }) };
      });

    renderAdminDashboard();
    await screen.findByText('EVT-JAZZ-01');

    await user.click(screen.getByRole('button', { name: /\+ seats/i }));
    const seatsInput = screen.getByLabelText(/additional seats/i);
    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    expect(await screen.findByText('37')).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/10\/seats$/),
      expect.objectContaining({
        method: 'PATCH',
        body: JSON.stringify({ additional_seats: 25 }),
      })
    );
  });

  it('filters bookings overview by event_id and status via GET /api/bookings', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (url) => {
        const urlStr = String(url);
        if (urlStr.endsWith('/api/events')) {
          return { ok: true, status: 200, json: async () => sampleEvents };
        }
        if (urlStr.includes('/api/bookings?')) {
          return { ok: true, status: 200, json: async () => [sampleBookings[1]] };
        }
        if (urlStr.endsWith('/api/bookings')) {
          return { ok: true, status: 200, json: async () => sampleBookings };
        }
        return { ok: false, status: 404, json: async () => ({ detail: 'Not found' }) };
      });

    renderAdminDashboard();
    await screen.findByText('Alice Smith');

    await user.selectOptions(screen.getByLabelText(/filter by event/i), '10');
    await user.selectOptions(screen.getByLabelText(/filter by status/i), 'cancelled');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      expect(screen.queryByText('Alice Smith')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Bob Jones')).toBeInTheDocument();

    const lastBookingsCall = fetchSpy.mock.calls
      .map((c) => String(c[0]))
      .filter((u) => u.includes('/api/bookings'))
      .pop();
    expect(lastBookingsCall).toContain('event_id=10');
    expect(lastBookingsCall).toContain('status=cancelled');
  });
});
