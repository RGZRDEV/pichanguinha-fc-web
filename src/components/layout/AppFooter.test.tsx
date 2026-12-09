import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AppFooter } from './AppFooter';

describe('AppFooter', () => {
  it('renders GitHub links for all 3 repositories, Novedades, API Docs, version pill and scroll-to-top', async () => {
    const scrollToSpy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <AppFooter apiVersion="0.6.2" />
      </MemoryRouter>
    );

    expect(screen.getByText('Pichanguinha FC')).toBeInTheDocument();

    const ghWeb = screen.getByRole('link', { name: 'GitHub Web' });
    const ghApi = screen.getByRole('link', { name: 'GitHub API' });
    const ghAuth = screen.getByRole('link', { name: 'GitHub Auth' });
    expect(ghWeb).toHaveAttribute('href', 'https://github.com/RGZRDEV/pichanguinha-fc-web');
    expect(ghApi).toHaveAttribute('href', 'https://github.com/RGZRDEV/pichanguinha-fc');
    expect(ghAuth).toHaveAttribute('href', 'https://github.com/RGZRDEV/pichanguinha-auth');

    expect(screen.getByRole('link', { name: 'Novedades' })).toHaveAttribute('href', '/novedades');
    expect(screen.getByRole('link', { name: 'API Docs' })).toHaveAttribute(
      'href',
      'https://api.pichanguinha.dev/swagger-ui.html'
    );

    expect(screen.getByText(`Web v${__APP_VERSION__}`)).toBeInTheDocument();
    expect(screen.getByText('· API v0.6.2')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '↑ Subir' }));
    expect(scrollToSpy).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });

    scrollToSpy.mockRestore();
  });
});
