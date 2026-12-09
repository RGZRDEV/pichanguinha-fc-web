import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { ToastViewport } from '../components/layout/ToastViewport';
import { THEME_STORAGE_KEY, ThemeProvider } from './ThemeContext';
import { ToastProvider, useToast } from './ToastContext';

function ToastHarness() {
  const { pushToast } = useToast();
  return (
    <div>
      <ThemeToggle />
      <button
        type="button"
        onClick={() =>
          pushToast({
            variant: 'goal',
            badge: "★ GOL FAVORITO · 67'",
            title: '¡Gol de Colo-Colo!',
            subtitle: 'Colo-Colo 2 - 1 U. Católica',
            crestUrl: 'https://media.api-sports.io/football/teams/2315.png',
            actionLabel: 'Ver Favoritos →',
            actionTo: '/favoritos',
          })
        }
      >
        Simular Gol Favorito
      </button>
      <button
        type="button"
        onClick={() =>
          pushToast({
            variant: 'info',
            title: 'Arsenal agregado a tus favoritos',
          })
        }
      >
        Simular Info
      </button>
    </div>
  );
}

describe('ThemeProvider and ToastProvider', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.dataset.theme = 'dark';
  });

  it('toggles between dark and light Soft Slate theme and persists choice', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ThemeProvider initialTheme="dark">
          <ToastProvider>
            <ToastHarness />
            <ToastViewport />
          </ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    const toggleBtn = screen.getByRole('button', { name: 'Cambiar a modo día' });
    await user.click(toggleBtn);

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(screen.getByRole('button', { name: 'Cambiar a modo nocturno' })).toBeInTheDocument();
  });

  it('renders high-visibility goal and info toasts and dismisses manually', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <ThemeProvider initialTheme="dark">
          <ToastProvider>
            <ToastHarness />
            <ToastViewport />
          </ToastProvider>
        </ThemeProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByRole('button', { name: 'Simular Gol Favorito' }));
    expect(screen.getByText("★ GOL FAVORITO · 67'")).toBeInTheDocument();
    expect(screen.getByText('¡Gol de Colo-Colo!')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ver Favoritos →' })).toHaveAttribute(
      'href',
      '/favoritos'
    );

    await user.click(screen.getByRole('button', { name: 'Simular Info' }));
    expect(screen.getByText('Arsenal agregado a tus favoritos')).toBeInTheDocument();

    const closeButtons = screen.getAllByRole('button', { name: 'Cerrar notificación' });
    await user.click(closeButtons[0]);
    expect(screen.queryByText('¡Gol de Colo-Colo!')).not.toBeInTheDocument();
  });
});
