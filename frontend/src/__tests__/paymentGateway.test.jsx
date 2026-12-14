import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import PaymentGatewayModal from '../components/PaymentGatewayModal';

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

const sampleEvent = {
  id: 10,
  event_code: 'EVT-LIVE-10',
  name: 'Arijit Singh Live',
  venue: 'DY Patil Stadium, Mumbai',
  category: 'concert',
  date_time: '2027-01-28T19:00:00Z',
  ticket_price: '1200.00',
  seats_available: 50,
};

function renderGateway(tickets = 1, onBookingConfirmed = vi.fn()) {
  seedAuthUser();
  return render(
    <MemoryRouter>
      <AuthProvider>
        <PaymentGatewayModal
          isOpen
          event={sampleEvent}
          tickets={tickets}
          onClose={vi.fn()}
          onBookingConfirmed={onBookingConfirmed}
        />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('PaymentGatewayModal', () => {
  it('displays threshold unlock messages below minAmount and applies unlocked bank offers', async () => {
    const user = userEvent.setup();
    renderGateway(1); // Subtotal: ₹1200 -> unlocks UPI100 & SBI150, locks ICICI10 (need 300) & HDFC250 (need 800)

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/add ₹800 more to unlock/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/add ₹300 more to unlock/i)).toBeInTheDocument();

    const applyButtons = within(dialog).getAllByRole('button', { name: /^apply$/i });
    await user.click(applyButtons[0]); // Apply SBI150 (₹150 off -> ₹1050.00)

    expect(within(dialog).getByText(/applied ✓/i)).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /pay ₹1050\.00 securely/i })
    ).toBeInTheDocument();
  });

  it('switches between UPI, Cards, and Net Banking tabs cleanly', async () => {
    const user = userEvent.setup();
    renderGateway(2); // Subtotal: ₹2400

    const dialog = screen.getByRole('dialog');

    // Default UPI tab
    await user.type(within(dialog).getByLabelText(/upi id/i), 'alice@okaxis');
    await user.click(within(dialog).getByRole('button', { name: /^verify$/i }));
    expect(within(dialog).getByText(/verified ✓/i)).toBeInTheDocument();

    // Switch to Cards tab
    await user.click(within(dialog).getByRole('button', { name: /^cards$/i }));
    await user.click(within(dialog).getByRole('button', { name: /fill demo card/i }));
    expect(within(dialog).getByLabelText(/card number/i)).toHaveValue(
      '4532 8910 2234 4242'
    );

    // Switch to Net Banking tab
    await user.click(within(dialog).getByRole('button', { name: /net banking/i }));
    await user.selectOptions(
      within(dialog).getByLabelText(/other indian banks/i),
      'Punjab National Bank'
    );
    expect(within(dialog).getByLabelText(/other indian banks/i)).toHaveValue(
      'Punjab National Bank'
    );
  });

  it('completes payment, persists booking, and renders Ticket Booked! with scannable QR code', async () => {
    const user = userEvent.setup();
    const onConfirmed = vi.fn();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      status: 201,
      json: async () => ({
        id: 777,
        user_id: 1,
        event_id: 10,
        tickets: 2,
        total_price: '2400.00',
        booked_at: '2026-12-14T12:00:00Z',
        status: 'confirmed',
      }),
    });

    renderGateway(2, onConfirmed);
    const dialog = screen.getByRole('dialog');

    await user.click(
      within(dialog).getByRole('button', { name: /pay ₹2400\.00 securely/i })
    );

    expect(await within(dialog).findByText(/ticket booked!/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/#EVT-777/)).toBeInTheDocument();
    expect(
      within(dialog).getByAltText(/booking entry qr code/i)
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /download pdf ticket/i })
    ).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: /view my bookings/i })
    ).toBeInTheDocument();

    expect(onConfirmed).toHaveBeenCalledTimes(1);
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/10\/book$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
      })
    );
  });
});
