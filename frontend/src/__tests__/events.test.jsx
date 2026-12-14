import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import EventsPage from '../pages/EventsPage';

function seedAuthUser() {
  localStorage.setItem('evently_token', 'jwt-user-token');
  localStorage.setItem(
    'evently_user',
    JSON.stringify({
      id: 1,
      name: 'Alice Smith',
      email: 'alice@example.com',
      role: 'user',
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
  {
    id: 11,
    event_code: 'EVT-CONF-02',
    name: 'Cloud Builders Summit',
    venue: 'Metro Convention Center',
    category: 'conference',
    date_time: '2027-06-20T09:00:00Z',
    ticket_price: '150.00',
    seats_available: 0,
  },
];

function renderEventsPage() {
  seedAuthUser();
  return render(
    <MemoryRouter initialEntries={['/events']}>
      <AuthProvider>
        <EventsPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Events Catalog, Search & Booking Flow', () => {
  it('loads upcoming events on mount and renders key event fields', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => sampleEvents,
    });

    renderEventsPage();

    expect(await screen.findByText('Midnight Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('EVT-JAZZ-01')).toBeInTheDocument();
    expect(screen.getByText('Blue Note Hall')).toBeInTheDocument();
    expect(screen.getAllByText(/concert/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/75\.00/)).toBeInTheDocument();
    expect(screen.getByText(/12 seats left/i)).toBeInTheDocument();
    expect(screen.getByText('Cloud Builders Summit')).toBeInTheDocument();

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events$/),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-user-token',
        }),
      })
    );
  });

  it('submits search filters to /api/events/search, handles empty results, and resets', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleEvents,
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [sampleEvents[0]],
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [],
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => sampleEvents,
      });

    renderEventsPage();
    await screen.findByText('Midnight Jazz Night');

    await user.type(screen.getByLabelText(/event name/i), 'Jazz');
    await user.type(screen.getByLabelText(/venue/i), 'Blue Note');
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert');
    await user.type(screen.getByLabelText(/min price/i), '50');
    await user.type(screen.getByLabelText(/max price/i), '100');
    await user.click(screen.getByRole('button', { name: /search/i }));

    await waitFor(() => {
      expect(screen.queryByText('Cloud Builders Summit')).not.toBeInTheDocument();
    });
    expect(screen.getByText('Midnight Jazz Night')).toBeInTheDocument();

    const searchCallUrl = fetchSpy.mock.calls[1][0];
    expect(searchCallUrl).toMatch(/\/api\/events\/search\?/);
    expect(searchCallUrl).toContain('name=Jazz');
    expect(searchCallUrl).toContain('venue=Blue+Note');
    expect(searchCallUrl).toContain('category=concert');
    expect(searchCallUrl).toContain('min_price=50');
    expect(searchCallUrl).toContain('max_price=100');

    // Empty search result
    await user.clear(screen.getByLabelText(/event name/i));
    await user.type(screen.getByLabelText(/event name/i), 'Nonexistent');
    await user.click(screen.getByRole('button', { name: /search/i }));

    expect(
      await screen.findByText(/no upcoming events match/i)
    ).toBeInTheDocument();

    // Clear filters resets back to GET /api/events
    await user.click(screen.getByRole('button', { name: /clear/i }));
    expect(await screen.findByText('Cloud Builders Summit')).toBeInTheDocument();
    expect(fetchSpy.mock.calls[3][0]).toMatch(/\/api\/events$/);
  });

  it('shows Sold Out indicator and disables booking button when seats_available is 0', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [sampleEvents[1]],
    });

    renderEventsPage();
    await screen.findByText('Cloud Builders Summit');

    const soldOutButton = screen.getByRole('button', { name: /sold out/i });
    expect(soldOutButton).toBeDisabled();
  });

  it('opens booking modal, calculates live total, submits booking, and updates seats_available', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [sampleEvents[0]],
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: async () => ({
          id: 501,
          user_id: 1,
          event_id: 10,
          tickets: 2,
          total_price: '150.00',
          booked_at: '2026-12-11T15:00:00Z',
          status: 'confirmed',
        }),
      });

    renderEventsPage();
    await screen.findByText('Midnight Jazz Night');

    await user.click(screen.getByRole('button', { name: /book tickets/i }));

    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getAllByText(/₹75\.00/).length).toBeGreaterThan(0);

    await user.click(within(dialog).getByRole('button', { name: /increase tickets/i }));
    expect(within(dialog).getAllByText(/₹150\.00/).length).toBeGreaterThan(0);

    await user.click(
      within(dialog).getByRole('button', { name: /proceed to pay/i })
    );

    const gateway = await screen.findByRole('dialog');
    await user.click(
      within(gateway).getByRole('button', { name: /pay ₹150\.00 securely/i })
    );

    expect(
      await within(gateway).findByText(/ticket booked!/i)
    ).toBeInTheDocument();
    await user.click(
      within(gateway).getByRole('button', { name: /close payment gateway/i })
    );

    expect(
      await screen.findByText(/booking confirmed/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/10 seats left/i)).toBeInTheDocument();

    expect(fetchSpy).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/api\/events\/10\/book$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
      })
    );
  });

  it('displays clear error feedback when booking fails with 409 Conflict', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [sampleEvents[0]],
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        json: async () => ({
          detail: 'Not enough seats available for this event.',
        }),
      });

    renderEventsPage();
    await screen.findByText('Midnight Jazz Night');

    await user.click(screen.getByRole('button', { name: /book tickets/i }));
    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: /proceed to pay/i })
    );
    const gateway = await screen.findByRole('dialog');
    await user.click(
      within(gateway).getByRole('button', { name: /pay ₹75\.00 securely/i })
    );

    expect(
      await within(gateway).findByText(/not enough seats available/i)
    ).toBeInTheDocument();
  });
});
