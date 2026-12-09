import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as authApiModule from '../services/authApi';
import { authApi } from '../services/authApi';
import { AuthProvider, useAuth } from './AuthContext';
import { SESSION_HINT_KEY } from './sessionHint';
import { ToastProvider } from './ToastContext';

const sampleUser = {
  id: 'u-1',
  email: 'hincha@pichanguinha.dev',
  username: 'hincha',
  displayName: 'Hincha Test',
  role: 'USER' as const,
  preferredCompetitionCode: 'PL',
  bio: null,
  timeFormat: '24h' as const,
  preferredTheme: 'dark' as const,
  totpEnabled: false,
  createdAt: '2026-12-01T00:00:00Z',
  lastLoginAt: null,
};

function AuthProbe() {
  const { status, isAuthenticated, user, login, logout } = useAuth();
  return (
    <div>
      <span data-testid="auth-status">{status}</span>
      <span data-testid="auth-user">{isAuthenticated && user ? user.username : 'none'}</span>
      <button
        type="button"
        onClick={() => void login({ identifier: 'hincha', password: 'Password123!' })}
      >
        Entrar
      </button>
      <button type="button" onClick={() => void logout()}>
        Salir
      </button>
    </div>
  );
}

describe('AuthContext sessionHint boot optimization', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.removeItem(SESSION_HINT_KEY);
  });

  it('skips /auth/refresh on initial visit when no session hint is present (zero 401 console noise)', async () => {
    vi.spyOn(authApiModule, 'isAuthServiceConfigured').mockReturnValue(true);
    const refreshSpy = vi.spyOn(authApi, 'refresh');

    render(
      <ToastProvider>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </ToastProvider>
    );

    expect(screen.getByTestId('auth-status')).toHaveTextContent('anonymous');
    expect(screen.getByTestId('auth-user')).toHaveTextContent('none');
    expect(refreshSpy).not.toHaveBeenCalled();
  });

  it('calls /auth/refresh when session hint exists, sets hint on login, and clears hint on logout', async () => {
    vi.spyOn(authApiModule, 'isAuthServiceConfigured').mockReturnValue(true);
    window.localStorage.setItem(SESSION_HINT_KEY, '1');

    const refreshSpy = vi.spyOn(authApi, 'refresh').mockResolvedValueOnce({
      requiresTwoFactor: false,
      accessToken: 'jwt-1',
      user: sampleUser,
    });
    const logoutSpy = vi.spyOn(authApi, 'logout').mockResolvedValue();

    const user = userEvent.setup();
    render(
      <ToastProvider>
        <AuthProvider>
          <AuthProbe />
        </AuthProvider>
      </ToastProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
      expect(screen.getByTestId('auth-user')).toHaveTextContent('hincha');
    });
    expect(refreshSpy).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole('button', { name: 'Salir' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('anonymous');
    });
    expect(logoutSpy).toHaveBeenCalledTimes(1);
    expect(window.localStorage.getItem(SESSION_HINT_KEY)).toBeNull();

    vi.spyOn(authApi, 'login').mockResolvedValueOnce({
      requiresTwoFactor: false,
      accessToken: 'jwt-2',
      user: sampleUser,
    });

    await user.click(screen.getByRole('button', { name: 'Entrar' }));
    await waitFor(() => {
      expect(screen.getByTestId('auth-status')).toHaveTextContent('authenticated');
    });
    expect(window.localStorage.getItem(SESSION_HINT_KEY)).toBe('1');
  });
});
