import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import MyBookingsPage from '../pages/MyBookingsPage';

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

const upcomingConfirmedBooking = {
  id: 101,
  user_id: 1,
  event_id: 10,
  tickets: 2,
  total_price: '150.00',
  booked_at: '2026-12-11T10:00:00Z',
  status: 'confirmed',
  event: {
    id: 10,
    event_code: 'EVT-JAZZ-01',
    name: 'Midnight Jazz Night',
    venue: 'Blue Note Hall',
    category: 'concert',
    date_time: '2027-05-15T19:30:00Z',
  },
};

const cancelledBooking = {
  id: 102,
  user_id: 1,
  event_id: 11,
  tickets: 1,
  total_price: '80.00',
  booked_at: '2026-12-10T10:00:00Z',
  status: 'cancelled',
  event: {
    id: 11,
    event_code: 'EVT-THEA-02',
    name: 'Hamlet Live',
    venue: 'Royal Theatre',
    category: 'theatre',
    date_time: '2027-06-01T18:00:00Z',
  },
};

const pastConfirmedBooking = {
  id: 103,
  user_id: 1,
  event_id: 12,
  tickets: 3,
  total_price: '90.00',
  booked_at: '2024-01-01T10:00:00Z',
  status: 'confirmed',
  event: {
    id: 12,
    event_code: 'EVT-PAST-03',
    name: 'Archive Rock Show',
    venue: 'Old Arena',
    category: 'concert',
    date_time: '2024-02-01T20:00:00Z',
  },
};

function renderMyBookingsPage() {
  seedAuthUser();
  return render(
    <MemoryRouter initialEntries={['/bookings']}>
      <AuthProvider>
        <MyBookingsPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('My Bookings History & Cancellation', () => {
  it('loads user bookings on mount and renders event and booking details', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [upcomingConfirmedBooking, cancelledBooking],
    });

    renderMyBookingsPage();

    expect(await screen.findByText('Midnight Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('EVT-JAZZ-01')).toBeInTheDocument();
    expect(screen.getByText('Blue Note Hall')).toBeInTheDocument();
    expect(screen.getByText(/2 tickets/i)).toBeInTheDocument();
    expect(screen.getByText(/\$150\.00/)).toBeInTheDocument();
    expect(screen.getByText(/^confirmed$/i)).toBeInTheDocument();

    expect(screen.getByText('Hamlet Live')).toBeInTheDocument();
    expect(screen.getByText(/^cancelled$/i)).toBeInTheDocument();

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/bookings\/me$/),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer jwt-user-token',
        }),
      })
    );
  });

  it('renders an empty-state message when the user has no bookings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [],
    });

    renderMyBookingsPage();

    expect(
      await screen.findByText(/no bookings yet/i)
    ).toBeInTheDocument();
  });

  it('cancels an upcoming confirmed booking via DELETE /api/bookings/{id} and updates status', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [upcomingConfirmedBooking],
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          ...upcomingConfirmedBooking,
          status: 'cancelled',
        }),
      });

    renderMyBookingsPage();
    await screen.findByText('Midnight Jazz Night');

    const cancelButton = screen.getByRole('button', { name: /cancel booking/i });
    expect(cancelButton).toBeEnabled();
    await user.click(cancelButton);

    await waitFor(() => {
      expect(screen.getByText(/^cancelled$/i)).toBeInTheDocument();
    });
    expect(
      screen.getByText(/booking cancelled/i)
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: /cancel booking/i })
    ).not.toBeInTheDocument();

    expect(fetchSpy).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/api\/bookings\/101$/),
      expect.objectContaining({ method: 'DELETE' })
    );
  });

  it('disables or hides cancel button for already-cancelled and past-event bookings', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => [cancelledBooking, pastConfirmedBooking],
    });

    renderMyBookingsPage();
    await screen.findByText('Hamlet Live');
    expect(screen.getByText('Archive Rock Show')).toBeInTheDocument();

    const cancelButtons = screen.queryAllByRole('button', {
      name: /cancel booking/i,
    });
    cancelButtons.forEach((btn) => expect(btn).toBeDisabled());
  });

  it('shows clear error feedback on cancellation failure and preserves confirmed status', async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => [upcomingConfirmedBooking],
      })
      .mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({
          detail: 'Bookings for past or started events cannot be cancelled.',
        }),
      });

    renderMyBookingsPage();
    await screen.findByText('Midnight Jazz Night');

    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    expect(
      await screen.findByText(/cannot be cancelled/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/^confirmed$/i)).toBeInTheDocument();
  });
});
