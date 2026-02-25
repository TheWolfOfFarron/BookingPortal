import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import ProviderDashboard from '../components/ProviderDashboard';
import { AuthContext } from '../context/AuthContext';

const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('ProviderDashboard Component', () => {
  const mockAuthContext = {
    token: 'fake-token',
    role: 'Provider',
    login: vi.fn(),
    logout: vi.fn(),
    isAuthenticated: true,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    global.fetch = vi.fn();
  });

  it('displays loading state initially', () => {
    global.fetch.mockImplementation(() => new Promise(() => {}));

    render(
      <AuthContext.Provider value={mockAuthContext}>
        <BrowserRouter>
          <ProviderDashboard />
        </BrowserRouter>
      </AuthContext.Provider>
    );

    expect(screen.getByText(/Loading your appointments/i)).toBeInTheDocument();
  });

  it('displays provider appointments after successful fetch', async () => {
    const mockAppointments = [
      {
        id: '1',
        clientName: 'John Doe',
        startTimeUtc: new Date('2026-03-01T10:00:00Z').toISOString(),
        endTimeUtc: new Date('2026-03-01T10:30:00Z').toISOString(),
      },
    ];

    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockAppointments,
    });

    render(
      <AuthContext.Provider value={mockAuthContext}>
        <BrowserRouter>
          <ProviderDashboard />
        </BrowserRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Provider Schedule/i)).toBeInTheDocument();
      expect(screen.getByText(/John Doe/i)).toBeInTheDocument();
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
          <ProviderDashboard />
        </BrowserRouter>
      </AuthContext.Provider>
    );

    await waitFor(() => {
      expect(screen.getByText(/No upcoming appointments/i)).toBeInTheDocument();
    });
  });
});
