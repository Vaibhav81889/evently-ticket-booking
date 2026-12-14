import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '../context/AuthContext';
import SignInModal from '../components/SignInModal';

function renderModal({ initialMode = 'signin' } = {}) {
  const onClose = vi.fn();
  render(
    <MemoryRouter initialEntries={['/']}>
      <AuthProvider>
        <Routes>
          <Route
            path="/"
            element={
              <SignInModal
                isOpen
                onClose={onClose}
                initialMode={initialMode}
              />
            }
          />
          <Route path="/events" element={<div>Events Page</div>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
  return { onClose };
}

describe('SignInModal OTP Sign-Up & Forgot Password flows', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it('completes OTP-based sign-up, stores auth token, closes modal, and navigates to /events', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/api/auth/signup/send-otp')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            message: 'OTP sent successfully',
            demo_otp: '123456',
          }),
        };
      }
      if (String(url).endsWith('/api/auth/signup/verify')) {
        return {
          ok: true,
          status: 201,
          json: async () => ({
            access_token: 'otp-jwt-token',
            token_type: 'bearer',
            user: {
              id: 42,
              name: 'Maya Patel',
              email: 'maya@example.com',
              role: 'user',
            },
          }),
        };
      }
      return {
        ok: false,
        status: 404,
        json: async () => ({ detail: 'Not found' }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    const { onClose } = renderModal();

    await user.click(screen.getByRole('button', { name: /create an account/i }));

    await user.type(screen.getByLabelText(/full name/i), 'Maya Patel');
    await user.type(screen.getByLabelText(/^email$/i), 'maya@example.com');
    await user.type(screen.getByLabelText(/^password$/i), 'secret123');
    await user.click(
      screen.getByRole('button', { name: /send verification otp/i })
    );

    expect(await screen.findByText('123456')).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/signup/send-otp'),
      expect.objectContaining({ method: 'POST' })
    );

    await user.type(screen.getByLabelText(/6-digit otp/i), '123456');
    await user.click(
      screen.getByRole('button', { name: /verify otp & create account/i })
    );

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1);
    });
    expect(localStorage.getItem('evently_token')).toBe('otp-jwt-token');
    expect(JSON.parse(localStorage.getItem('evently_user'))).toMatchObject({
      email: 'maya@example.com',
      role: 'user',
    });
    expect(await screen.findByText('Events Page')).toBeInTheDocument();
  });

  it('completes forgot-password OTP flow and returns to Sign In with pre-filled email', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (url) => {
      if (String(url).endsWith('/api/auth/forgot-password/send-otp')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            message: 'OTP sent successfully',
            demo_otp: '654321',
          }),
        };
      }
      if (String(url).endsWith('/api/auth/forgot-password/reset')) {
        return {
          ok: true,
          status: 200,
          json: async () => ({
            message: 'Password updated successfully',
          }),
        };
      }
      return {
        ok: false,
        status: 404,
        json: async () => ({ detail: 'Not found' }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);

    renderModal();

    await user.click(screen.getByRole('button', { name: /forgot password\?/i }));

    await user.type(
      screen.getByLabelText(/registered email/i),
      'alex@example.com'
    );
    await user.click(screen.getByRole('button', { name: /send reset otp/i }));

    expect(await screen.findByText('654321')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/6-digit otp/i), '654321');
    await user.click(screen.getByRole('button', { name: /^verify otp$/i }));

    await user.type(
      screen.getByLabelText(/create new password/i, { selector: 'input' }),
      'NewPass123!'
    );
    await user.type(
      screen.getByLabelText(/confirm new password/i),
      'NewPass123!'
    );
    await user.click(
      screen.getByRole('button', { name: /save new password/i })
    );

    expect(
      await screen.findByText(
        /password reset successful\. sign in with your new password\./i
      )
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/^email$/i)).toHaveValue('alex@example.com');
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/forgot-password/reset'),
      expect.objectContaining({ method: 'POST' })
    );
  });
});
