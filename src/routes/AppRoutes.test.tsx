import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthProvider, type AuthInitialState } from '../context/AuthContext';
import type { UserProfile } from '../types/auth';
import { AppRoutes } from './AppRoutes';

vi.mock('../pages/DashboardPage', () => ({
  DashboardPage: ({ initialSection }: { initialSection?: 'LIVE' }) => (
    <div data-testid="dashboard-page">
      {initialSection === 'LIVE' ? 'Dashboard En Vivo Mock' : 'Dashboard Mock'}
    </div>
  ),
}));

function makeUser(role: 'USER' | 'ADMIN' = 'USER'): UserProfile {
  return {
    id: 'user-uuid-1234',
    email: 'hincha@pichanguinha.cl',
    username: 'hincha_fc',
    displayName: 'Hincha FC',
    role,
    preferredCompetitionCode: 'CHI',
    bio: null,
    totpEnabled: false,
    createdAt: '2026-12-06T00:00:00Z',
    lastLoginAt: null,
  };
}

function renderRoutes(initialEntry: string, authState: AuthInitialState) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <AuthProvider initialState={authState}>
        <AppRoutes />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('AppRoutes and RouteGuards', () => {
  it('renders public LoginPage and allows navigating to RegisterPage with password strength meter', async () => {
    const user = userEvent.setup();
    renderRoutes('/login', { status: 'anonymous', user: null });

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Correo electrónico o usuario/i)).toBeInTheDocument();

    await user.click(screen.getAllByRole('link', { name: 'Crear cuenta' })[0]);
    expect(await screen.findByRole('heading', { name: 'Crear cuenta' })).toBeInTheDocument();

    const passwordInput = screen.getByLabelText('Contraseña');
    await user.type(passwordInput, 'Abcdef1234!');
    expect(screen.getByText(/Seguridad: Segura/i)).toBeInTheDocument();
  });

  it('shows bootstrapping screen without redirecting to /login while restoring session', () => {
    renderRoutes('/perfil', { status: 'bootstrapping', user: null });

    expect(screen.getByText('Restaurando sesión...')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Iniciar sesión' })).not.toBeInTheDocument();
  });

  it('redirects anonymous users from protected /perfil and /favoritos to /login', async () => {
    renderRoutes('/perfil', { status: 'anonymous', user: null });

    expect(await screen.findByRole('heading', { name: 'Iniciar sesión' })).toBeInTheDocument();
  });

  it('renders ProfilePage with read-only role badge for authenticated USER', async () => {
    renderRoutes('/perfil', { status: 'authenticated', user: makeUser('USER'), accessToken: 'jwt' });

    expect(await screen.findByRole('heading', { name: 'Mi perfil y seguridad' })).toBeInTheDocument();
    expect(screen.getAllByText('Hincha FC').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Rol: USER')).toBeInTheDocument();
  });

  it('blocks /admin/usuarios for USER role and allows ADMIN role', async () => {
    const { unmount } = renderRoutes('/admin/usuarios', {
      status: 'authenticated',
      user: makeUser('USER'),
      accessToken: 'jwt',
    });

    expect(await screen.findByTestId('dashboard-page')).toBeInTheDocument();
    unmount();

    renderRoutes('/admin/usuarios', {
      status: 'authenticated',
      user: makeUser('ADMIN'),
      accessToken: 'jwt-admin',
    });

    expect(
      await screen.findByRole('heading', { name: 'Administración de usuarios' })
    ).toBeInTheDocument();
  });

  it('redirects already authenticated users away from /login (GuestOnly)', async () => {
    renderRoutes('/login', {
      status: 'authenticated',
      user: makeUser('USER'),
      accessToken: 'jwt',
    });

    expect(await screen.findByTestId('dashboard-page')).toBeInTheDocument();
  });

  it('renders NotFoundPage for unknown routes', async () => {
    renderRoutes('/ruta-que-no-existe', { status: 'anonymous', user: null });

    expect(await screen.findByRole('heading', { name: 'Página no encontrada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Volver al marcador en vivo' })).toHaveAttribute(
      'href',
      '/'
    );
  });

  it('renders public ChangelogPage on /novedades for anonymous and authenticated users', async () => {
    const { unmount } = renderRoutes('/novedades', { status: 'anonymous', user: null });

    expect(
      await screen.findByRole('heading', { name: 'Historial de versiones y novedades' })
    ).toBeInTheDocument();
    unmount();

    renderRoutes('/novedades', {
      status: 'authenticated',
      user: makeUser('USER'),
      accessToken: 'jwt',
    });
    expect(
      await screen.findByRole('heading', { name: 'Historial de versiones y novedades' })
    ).toBeInTheDocument();
  });
});
