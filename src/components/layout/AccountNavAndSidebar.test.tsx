import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../../context/AuthContext';
import { PreferencesProvider } from '../../context/PreferencesContext';
import { TIME_FORMAT_STORAGE_KEY } from '../../context/preferencesStorage';
import { ThemeProvider } from '../../context/ThemeContext';
import { authApi } from '../../services/authApi';
import { LeagueSidebar } from '../LeagueSidebar';
import { AccountNav } from './AccountNav';

describe('AccountNav mobile drawer and collapsible LeagueSidebar', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.removeItem(TIME_FORMAT_STORAGE_KEY);
  });

  it('opens mobile drawer from the right trigger showing Cuenta, Plataforma, Tema, Horario and Cerrar sesión', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ThemeProvider initialTheme="dark">
          <AuthProvider
            initialState={{
              status: 'authenticated',
              user: {
                id: 'u1',
                email: 'rodrigo@pichanguinha.dev',
                username: 'rgzr',
                displayName: 'Rodrigo González',
                role: 'ADMIN',
                preferredCompetitionCode: 'CHI',
                bio: null,
                timeFormat: '24h',
                preferredTheme: 'dark',
                totpEnabled: true,
                createdAt: '2026-12-01T00:00:00Z',
                lastLoginAt: null,
              },
              accessToken: 'jwt',
            }}
          >
            <PreferencesProvider>
              <AccountNav />
            </PreferencesProvider>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    const trigger = screen.getByRole('button', { name: 'Abrir menú' });
    await user.click(trigger);

    const dialog = screen.getByRole('dialog', { name: 'Menú de cuenta y opciones' });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText('★ Mis Favoritos')).toBeInTheDocument();
    expect(screen.getByText('Mi Perfil y Seguridad')).toBeInTheDocument();
    expect(screen.getByText('Panel de Administración')).toBeInTheDocument();
    expect(screen.getByText('Novedades y versiones')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Día/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '12h' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cerrar sesión' })).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: '12h' }));
    expect(window.localStorage.getItem(TIME_FORMAT_STORAGE_KEY)).toBe('12h');

    await user.click(within(dialog).getByRole('button', { name: 'Cerrar menú' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens compact grouped desktop profile menu and allows switching time format', async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, 'updatePreferences').mockResolvedValue({
      id: 'u1',
      email: 'rodrigo@pichanguinha.dev',
      username: 'rgzr',
      displayName: 'Rodrigo González',
      role: 'ADMIN',
      preferredCompetitionCode: 'CHI',
      bio: null,
      timeFormat: '12h',
      preferredTheme: 'dark',
      totpEnabled: true,
      createdAt: '2026-12-01T00:00:00Z',
      lastLoginAt: null,
    });

    render(
      <MemoryRouter>
        <ThemeProvider initialTheme="dark">
          <AuthProvider
            initialState={{
              status: 'authenticated',
              user: {
                id: 'u1',
                email: 'rodrigo@pichanguinha.dev',
                username: 'rgzr',
                displayName: 'Rodrigo González',
                role: 'ADMIN',
                preferredCompetitionCode: 'CHI',
                bio: null,
                timeFormat: '24h',
                preferredTheme: 'dark',
                totpEnabled: true,
                createdAt: '2026-12-01T00:00:00Z',
                lastLoginAt: null,
              },
              accessToken: 'jwt',
            }}
          >
            <PreferencesProvider>
              <AccountNav />
            </PreferencesProvider>
          </AuthProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    const desktopTrigger = screen.getByRole('button', { name: 'Menú de cuenta en escritorio' });
    await user.click(desktopTrigger);

    const menuRegion = screen.getByRole('region', { name: 'Opciones de cuenta' });
    expect(within(menuRegion).getByText('Mi Perfil y Seguridad')).toBeInTheDocument();
    expect(within(menuRegion).getByText('Horario')).toBeInTheDocument();
    await user.click(within(menuRegion).getByRole('button', { name: '12h' }));
    expect(window.localStorage.getItem(TIME_FORMAT_STORAGE_KEY)).toBe('12h');
  });

  it('toggles LeagueSidebar collapsed state cleanly', async () => {
    const user = userEvent.setup();
    const onToggleCollapse = vi.fn();

    render(
      <MemoryRouter>
        <LeagueSidebar
          competitions={[
            {
              id: 1,
              code: 'CHI',
              name: 'Liga de Primera Chile',
              areaName: 'Chile',
              emblemUrl: null,
              currentMatchday: 14,
              updatedAt: '2026-12-08T00:00:00Z',
            },
          ]}
          selectedCode="CHI"
          liveCountByComp={{ CHI: 1 }}
          totalLiveCount={1}
          streamState="connected"
          collapsed={false}
          onSelect={vi.fn()}
          onToggleCollapse={onToggleCollapse}
        />
      </MemoryRouter>
    );

    const toggleBtn = screen.getByRole('button', { name: 'Contraer menú de ligas' });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'true');
    await user.click(toggleBtn);
    expect(onToggleCollapse).toHaveBeenCalledTimes(1);
  });
});
