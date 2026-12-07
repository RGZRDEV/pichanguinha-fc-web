import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { authApi } from '../services/authApi';
import type { AdminUserRow, UserProfile } from '../types/auth';
import { AdminUsersPage } from './AdminUsersPage';

const adminUser: UserProfile = {
  id: 'uuid-admin',
  email: 'admin@pichanguinha.cl',
  username: 'super_admin',
  displayName: 'Super Admin',
  role: 'ADMIN',
  preferredCompetitionCode: null,
  bio: null,
  totpEnabled: false,
  createdAt: '2026-12-06T00:00:00Z',
  lastLoginAt: '2026-12-06T20:00:00Z',
};

const rows: AdminUserRow[] = [
  {
    id: 'uuid-admin',
    email: 'admin@pichanguinha.cl',
    username: 'super_admin',
    displayName: 'Super Admin',
    role: 'ADMIN',
    enabled: true,
    totpEnabled: false,
    createdAt: '2026-12-06T00:00:00Z',
    lastLoginAt: '2026-12-06T20:00:00Z',
  },
  {
    id: 'uuid-fan',
    email: 'fan@pichanguinha.cl',
    username: 'fan_uno',
    displayName: 'Fan Uno',
    role: 'USER',
    enabled: true,
    totpEnabled: false,
    createdAt: '2026-12-06T01:00:00Z',
    lastLoginAt: null,
  },
];

describe('AdminUsersPage', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_AUTH_API_BASE_URL', 'http://localhost:8082/api');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('lists users, filters by search, promotes a user and guards self-deactivation', async () => {
    const listSpy = vi.spyOn(authApi, 'listAdminUsers').mockResolvedValue({
      items: rows,
      page: 0,
      size: 10,
      totalItems: 2,
      totalPages: 1,
    });
    const roleSpy = vi.spyOn(authApi, 'updateAdminUserRole').mockResolvedValue({
      ...rows[1],
      role: 'ADMIN',
    });
    const statusSpy = vi.spyOn(authApi, 'updateAdminUserStatus').mockResolvedValue({
      ...rows[1],
      enabled: false,
    });

    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <AuthProvider
          initialState={{ status: 'authenticated', user: adminUser, accessToken: 'jwt-admin' }}
        >
          <AdminUsersPage />
        </AuthProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Fan Uno')).toBeInTheDocument();
    expect(screen.getByText('Página 1 de 1 · 2 usuarios')).toBeInTheDocument();

    // Auto-desactivación protegida para el admin actual
    const deactivateButtons = screen.getAllByRole('button', { name: 'Desactivar' });
    expect(deactivateButtons[0]).toBeDisabled();
    expect(deactivateButtons[1]).toBeEnabled();

    // Promover a ADMIN
    await user.click(screen.getByRole('button', { name: 'Hacer ADMIN' }));
    await waitFor(() => {
      expect(roleSpy).toHaveBeenCalledWith('uuid-fan', 'ADMIN');
    });

    // Desactivar al otro usuario
    await user.click(deactivateButtons[1]);
    await waitFor(() => {
      expect(statusSpy).toHaveBeenCalledWith('uuid-fan', false);
    });
    expect(await screen.findByText('Suspendido')).toBeInTheDocument();

    // Búsqueda
    await user.type(screen.getByLabelText('Buscar usuarios'), 'fan_uno');
    await user.click(screen.getByRole('button', { name: 'Buscar' }));
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith({ page: 0, size: 10, q: 'fan_uno' });
    });
  });
});
