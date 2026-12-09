import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { RELEASES } from '../data/releases';
import { footballApi } from '../services/api';
import * as authApiModule from '../services/authApi';
import { ChangelogPage } from './ChangelogPage';

function renderChangelog() {
  return render(
    <MemoryRouter initialEntries={['/novedades']}>
      <AuthProvider initialState={{ status: 'anonymous', user: null }}>
        <ChangelogPage />
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('ChangelogPage (/novedades)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('displays live versions for Web, Core API and Auth API along with the full timeline', async () => {
    vi.spyOn(footballApi, 'getHealth').mockResolvedValue({
      status: 'UP',
      version: '0.6.2',
      provider: 'api-football',
      simulatedMode: false,
      liveMatches: 0,
      sseClients: 1,
      timestamp: '2026-12-08T22:00:00Z',
    });
    vi.spyOn(authApiModule, 'getAuthHealth').mockResolvedValue({
      status: 'UP',
      service: 'pichanguinha-auth',
      version: '0.2.2',
      keyId: 'pichanguinha-auth-prod-1',
      algorithm: 'RS256',
      timestamp: '2026-12-08T22:00:00Z',
    });

    renderChangelog();

    expect(
      screen.getByRole('heading', { name: 'Historial de versiones y novedades' })
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText('v0.6.2').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('v0.2.2').length).toBeGreaterThanOrEqual(1);
    });

    expect(screen.getAllByText(`v${__APP_VERSION__}`).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Fuente api-football/i)).toBeInTheDocument();
    expect(screen.getByText(/RS256 \/ JWKS/i)).toBeInTheDocument();
    expect(
      screen.getByText(
        (_content, element) =>
          element?.tagName === 'P' &&
          new RegExp(`Mostrando\\s+${RELEASES.length}\\s+de\\s+${RELEASES.length}\\s+lanzamientos`).test(
            element.textContent ?? ''
          )
      )
    ).toBeInTheDocument();
  });

  it('filters releases by component, category and search query, and resets cleanly', async () => {
    vi.spyOn(footballApi, 'getHealth').mockRejectedValue(new Error('offline'));
    vi.spyOn(authApiModule, 'getAuthHealth').mockResolvedValue(null);

    const user = userEvent.setup();
    renderChangelog();

    const authCount = RELEASES.filter((r) => r.component === 'auth').length;
    await user.click(screen.getByRole('button', { name: new RegExp(`Auth API\\s*${authCount}`) }));

    expect(
      screen.getByText('Motor 2FA TOTP cifrado con AES-256-GCM y recuperación por correo')
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Apartado público de Historial de Versiones y Novedades (/novedades)')
    ).not.toBeInTheDocument();

    const searchInput = screen.getByLabelText('Buscar en historial de versiones');
    await user.type(searchInput, '2FA');
    expect(
      screen.getByText('Motor 2FA TOTP cifrado con AES-256-GCM y recuperación por correo')
    ).toBeInTheDocument();

    await user.clear(searchInput);
    await user.type(searchInput, 'termino-que-no-existe-xyz');
    expect(
      screen.getByText(/No encontramos versiones que coincidan con los filtros seleccionados/i)
    ).toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: 'Restablecer filtros' })[0]);
    expect(
      screen.getByText(
        'Modo Día Soft Slate, Drawer Móvil, Toasts de Alta Visibilidad y Responsividad Total'
      )
    ).toBeInTheDocument();
  });
});
