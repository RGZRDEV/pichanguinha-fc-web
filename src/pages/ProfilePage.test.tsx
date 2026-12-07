import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { authApi } from '../services/authApi';
import type { SessionInfo, UserProfile } from '../types/auth';
import { ProfilePage } from './ProfilePage';

const baseUser: UserProfile = {
  id: 'uuid-user-1',
  email: 'hincha@pichanguinha.cl',
  username: 'hincha_cl',
  displayName: 'Hincha Original',
  role: 'USER',
  preferredCompetitionCode: 'CHI',
  bio: 'Seguidor del fútbol',
  totpEnabled: false,
  createdAt: '2026-12-06T00:00:00Z',
  lastLoginAt: '2026-12-06T20:00:00Z',
};

const sampleSessions: SessionInfo[] = [
  {
    id: 'sess-current',
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X) Chrome/130.0.0.0',
    ipAddress: '127.0.0.1',
    createdAt: '2026-12-06T19:00:00Z',
    expiresAt: '2027-01-05T19:00:00Z',
    current: true,
  },
  {
    id: 'sess-other',
    userAgent: 'Mozilla/5.0 (Windows NT 10.0) Firefox/131.0',
    ipAddress: '192.168.1.20',
    createdAt: '2026-12-05T15:00:00Z',
    expiresAt: '2027-01-04T15:00:00Z',
    current: false,
  },
];

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_AUTH_API_BASE_URL', 'http://localhost:8082/api');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('loads and revokes active sessions, updates profile and changes password', async () => {
    vi.spyOn(authApi, 'listSessions').mockResolvedValue(sampleSessions);
    const revokeSpy = vi.spyOn(authApi, 'revokeSession').mockResolvedValue();
    const updateSpy = vi.spyOn(authApi, 'updateProfile').mockResolvedValue({
      ...baseUser,
      displayName: 'Hincha Renovado',
      bio: 'Nueva bio',
      preferredCompetitionCode: 'PL',
    });
    const pwdSpy = vi.spyOn(authApi, 'changePassword').mockResolvedValue();

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider
          initialState={{ status: 'authenticated', user: baseUser, accessToken: 'jwt-1' }}
        >
          <ProfilePage />
        </AuthProvider>
      </MemoryRouter>
    );

    // Sesiones cargadas
    expect(await screen.findByText('Chrome en macOS')).toBeInTheDocument();
    expect(screen.getByText('Firefox en Windows')).toBeInTheDocument();
    expect(screen.getByText('Sesión actual')).toBeInTheDocument();

    // Revocar segunda sesión
    const revokeButtons = screen.getAllByRole('button', { name: 'Revocar' });
    await user.click(revokeButtons[1]);
    await waitFor(() => {
      expect(revokeSpy).toHaveBeenCalledWith('sess-other');
    });
    expect(screen.queryByText('Firefox en Windows')).not.toBeInTheDocument();

    // Actualizar perfil
    const nameInput = screen.getByLabelText('Nombre visible');
    await user.clear(nameInput);
    await user.type(nameInput, 'Hincha Renovado');
    await user.selectOptions(screen.getByLabelText('Liga preferida'), 'PL');
    const bioInput = screen.getByLabelText(/Biografía/i);
    await user.clear(bioInput);
    await user.type(bioInput, 'Nueva bio');
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({
        displayName: 'Hincha Renovado',
        bio: 'Nueva bio',
        preferredCompetitionCode: 'PL',
      });
    });
    expect(await screen.findByText('Perfil actualizado correctamente.')).toBeInTheDocument();
    expect(screen.getAllByText('Hincha Renovado').length).toBeGreaterThanOrEqual(1);

    // Cambiar contraseña
    await user.type(screen.getByLabelText('Contraseña actual'), 'ClaveActual123!');
    await user.type(screen.getByLabelText('Nueva contraseña'), 'ClaveNueva456!');
    await user.type(screen.getByLabelText('Confirmar nueva contraseña'), 'ClaveNueva456!');
    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }));

    await waitFor(() => {
      expect(pwdSpy).toHaveBeenCalledWith({
        currentPassword: 'ClaveActual123!',
        newPassword: 'ClaveNueva456!',
      });
    });
    expect(
      await screen.findByText(/Contraseña actualizada\. Tus sesiones previas fueron revocadas/i)
    ).toBeInTheDocument();
  });
});
