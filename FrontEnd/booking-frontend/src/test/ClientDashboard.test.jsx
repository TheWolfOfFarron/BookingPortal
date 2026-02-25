import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ClientDashboard from '../components/ClientDashboard';
import { AuthContext } from '../context/AuthContext';

describe('ClientDashboard Component', () => {
  const mockAuthContext = {
    token: 'fake-token',
    role: 'Client',
    login: vi.fn(),
    logout: vi.fn(),
    isAuthenticated: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('displays loading state initially', () => {
    global.fetch.mockImplementation(() => new Promise(() => {})); // Never resolves

    render(
      <AuthContext.Provider value={mockAuthContext}>
        <BrowserRouter>
          <ClientDashboard />
        </BrowserRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText(/Loading your appointments/i)).toBeInTheDocument();
  });

  it('displays appointments after successful fetch', async () => {
    const mockAppointments = [
      {
        id: '1',
        startTimeUtc: new Date('2026-03-01T10:00:00Z').toISOString(),
        endTimeUtc: new Date('2026-03-01T10:30:00Z').toISOString(),
        providerId: 'provider1',
        clientId: 'client1',
      },
    ];

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockAppointments,
    });

    render(
      <AuthContext.Provider value={mockAuthContext}>
        <BrowserRouter>
          <ClientDashboard />
        </BrowserRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Your Schedule/i)).toBeInTheDocument();
    });
  });

  it('displays error message when fetch fails', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: false,
      json: async () => ({ message: 'Failed to load' }),
    });

    render(
      <AuthContext.Provider value={mockAuthContext}>
        <BrowserRouter>
          <ClientDashboard />
        </BrowserRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Failed to load appointments/i)).toBeInTheDocument();
    });
  });

  it('displays empty state when no appointments', async () => {
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => [],
    });

    render(
      <AuthContext.Provider value={mockAuthContext}>
        <BrowserRouter>
          <ClientDashboard />
        </BrowserRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/No appointments booked yet/i)).toBeInTheDocument();
    });
  });
});
