import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { AuthProvider, AuthContext } from '../context/AuthContext';
import { useContext } from 'react';

describe('AuthContext', () => {
  it('provides default authentication state', () => {
    const TestComponent = () => {
      const { isAuthenticated, token, role } = useContext(AuthContext);
      return (
        <div>
          <span data-testid="auth-status">{isAuthenticated ? 'authenticated' : 'not authenticated'}</span>
          <span data-testid="token">{token || 'no token'}</span>
          <span data-testid="role">{role || 'no role'}</span>
        </div>
      );
    };

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('not authenticated');
    expect(screen.getByTestId('token')).toHaveTextContent('no token');
    expect(screen.getByTestId('role')).toHaveTextContent('no role');
  });

  it('provides login and logout functions', () => {
    const TestComponent = () => {
      const { login, logout, isAuthenticated } = useContext(AuthContext);
      return (
        <div>
          <button onClick={() => login('test-token', 'Client')}>Login</button>
          <button onClick={logout}>Logout</button>
          <span data-testid="auth-status">{isAuthenticated ? 'authenticated' : 'not authenticated'}</span>
        </div>
      );
    };

    render(
      <AuthProvider>
        <TestComponent />
      </AuthProvider>
    );

    const loginButton = screen.getByText('Login');
    const logoutButton = screen.getByText('Logout');

    expect(loginButton).toBeInTheDocument();
    expect(logoutButton).toBeInTheDocument();
  });
});
