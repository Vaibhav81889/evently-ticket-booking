import { describe, expect, it, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

import { AuthProvider } from '../context/AuthContext';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import Navbar from '../components/Navbar';
import ProtectedRoute from '../components/ProtectedRoute';
import AdminRoute from '../components/AdminRoute';

function mockFetchJson(status, body) {
  return vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  });
}

describe('Auth Flow & Route Guards', () => {
  it('logs in a regular user, stores token/user, and navigates to /events', async () => {
    const user = userEvent.setup();
    const fetchSpy = mockFetchJson(200, {
      access_token: 'jwt-user-token',
      token_type: 'bearer',
      user: {
        id: 1,
        name: 'Alice Smith',
        email: 'alice@example.com',
        role: 'user',
      },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/events" element={<div>Events Discover View</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'StrongPassword123');
    await user.click(screen.getByRole('button', { name: /sign in|log in/i }));

    await waitFor(() => {
      expect(screen.getByText('Events Discover View')).toBeInTheDocument();
    });

    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/auth\/login$/),
      expect.objectContaining({ method: 'POST' })
    );
    expect(localStorage.getItem('evently_token')).toBe('jwt-user-token');
    expect(JSON.parse(localStorage.getItem('evently_user'))).toMatchObject({
      email: 'alice@example.com',
      role: 'user',
    });
  });

  it('logs in an admin user and navigates to /admin', async () => {
    const user = userEvent.setup();
    mockFetchJson(200, {
      access_token: 'jwt-admin-token',
      token_type: 'bearer',
      user: {
        id: 99,
        name: 'Evently Admin',
        email: 'admin@example.com',
        role: 'admin',
      },
    });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/admin" element={<div>Admin Console View</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email/i), 'admin@example.com');
    await user.type(screen.getByLabelText(/password/i), 'AdminSecret123');
    await user.click(screen.getByRole('button', { name: /sign in|log in/i }));

    await waitFor(() => {
      expect(screen.getByText('Admin Console View')).toBeInTheDocument();
    });
  });

  it('displays clear error feedback when login returns 401 Unauthorized', async () => {
    const user = userEvent.setup();
    mockFetchJson(401, { detail: 'Invalid email or password.' });

    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'WrongPassword');
    await user.click(screen.getByRole('button', { name: /sign in|log in/i }));

    expect(
      await screen.findByText(/invalid email or password/i)
    ).toBeInTheDocument();
  });

  it('validates register inputs and displays 409 Conflict error feedback', async () => {
    const user = userEvent.setup();
    const fetchSpy = mockFetchJson(409, {
      detail: 'An account with this email already exists.',
    });

    render(
      <MemoryRouter initialEntries={['/register']}>
        <AuthProvider>
          <Routes>
            <Route path="/register" element={<RegisterPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    // Inline validation blocks submission with short password
    await user.type(screen.getByLabelText(/name/i), 'Alice');
    await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
    await user.type(screen.getByLabelText(/password/i), 'short');
    await user.click(screen.getByRole('button', { name: /create account|register|sign up/i }));

    expect(
      await screen.findByText(/at least 8 characters/i)
    ).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();

    // Fix password -> submits and shows 409 conflict message
    await user.clear(screen.getByLabelText(/password/i));
    await user.type(screen.getByLabelText(/password/i), 'StrongPassword123');
    await user.click(screen.getByRole('button', { name: /create account|register|sign up/i }));

    expect(
      await screen.findByText(/an account with this email already exists/i)
    ).toBeInTheDocument();
    expect(fetchSpy).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/auth\/register$/),
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('redirects unauthenticated visitors via ProtectedRoute and enforces AdminRoute', () => {
    // 1. Unauthenticated visitor redirected to /login
    const { unmount } = render(
      <MemoryRouter initialEntries={['/events']}>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<div>Login Screen</div>} />
            <Route
              path="/events"
              element={
                <ProtectedRoute>
                  <div>Protected Events</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Login Screen')).toBeInTheDocument();
    unmount();

    // 2. Regular user blocked from /admin
    localStorage.setItem('evently_token', 'user-token');
    localStorage.setItem(
      'evently_user',
      JSON.stringify({ id: 1, name: 'Regular', email: 'u@example.com', role: 'user' })
    );
    const { unmount: unmountUser } = render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route path="/events" element={<div>Events Fallback</div>} />
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <div>Secret Admin Console</div>
                </AdminRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.queryByText('Secret Admin Console')).not.toBeInTheDocument();
    expect(screen.getByText('Events Fallback')).toBeInTheDocument();
    unmountUser();

    // 3. Admin user allowed on /admin
    localStorage.setItem('evently_token', 'admin-token');
    localStorage.setItem(
      'evently_user',
      JSON.stringify({ id: 2, name: 'Boss', email: 'a@example.com', role: 'admin' })
    );
    render(
      <MemoryRouter initialEntries={['/admin']}>
        <AuthProvider>
          <Routes>
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <div>Secret Admin Console</div>
                </AdminRoute>
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );
    expect(screen.getByText('Secret Admin Console')).toBeInTheDocument();
  });

  it('displays user name and role in Navbar and clears auth state on logout', async () => {
    const user = userEvent.setup();
    localStorage.setItem('evently_token', 'user-token');
    localStorage.setItem(
      'evently_user',
      JSON.stringify({ id: 1, name: 'Alice Smith', email: 'alice@example.com', role: 'user' })
    );

    render(
      <MemoryRouter initialEntries={['/events']}>
        <AuthProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<div>Logged Out Screen</div>} />
            <Route path="/events" element={<div>Events Page</div>} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    expect(screen.getByText('Alice Smith')).toBeInTheDocument();
    expect(screen.getByText(/user/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /alice smith/i }));
    await user.click(screen.getByRole('button', { name: /log ?out|sign out/i }));

    expect(localStorage.getItem('evently_token')).toBeNull();
    expect(localStorage.getItem('evently_user')).toBeNull();
    await waitFor(() => {
      expect(screen.getByText('Logged Out Screen')).toBeInTheDocument();
    });
  });
});
