import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes/paths';

interface AppFooterProps {
  apiVersion?: string | null;
}

const REPO_LINKS = [
  { label: 'GitHub Web', href: 'https://github.com/RGZRDEV/pichanguinha-fc-web' },
  { label: 'GitHub API', href: 'https://github.com/RGZRDEV/pichanguinha-fc' },
  { label: 'GitHub Auth', href: 'https://github.com/RGZRDEV/pichanguinha-auth' },
] as const;

export function AppFooter({ apiVersion }: AppFooterProps) {
  const handleScrollTop = () => {
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  return (
    <footer className="app-footer">
      <div className="footer-brand">
        <strong className="footer-brand-title">Pichanguinha FC</strong>
        <span className="footer-brand-subtitle">Ecosistema de fútbol en tiempo real</span>
      </div>

      <nav className="footer-links" aria-label="Enlaces del proyecto">
        <div className="footer-repos">
          {REPO_LINKS.map((repo) => (
            <a
              key={repo.href}
              href={repo.href}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-link"
            >
              {repo.label}
            </a>
          ))}
        </div>

        <span className="footer-divider" aria-hidden="true">
          |
        </span>

        <div className="footer-utils">
          <Link to={ROUTES.CHANGELOG} className="footer-link">
            Novedades
          </Link>
          <a
            href="https://api.pichanguinha.dev/swagger-ui.html"
            target="_blank"
            rel="noopener noreferrer"
            className="footer-link"
          >
            API Docs
          </a>
          <button
            type="button"
            className="footer-link footer-top-btn"
            onClick={handleScrollTop}
          >
            ↑ Subir
          </button>
        </div>
      </nav>

      <Link
        to={ROUTES.CHANGELOG}
        className="footer-version-pill"
        title="Ver historial completo de versiones y novedades"
      >
        <span>Web v{__APP_VERSION__}</span>
        {apiVersion && <span>· API v{apiVersion}</span>}
      </Link>
    </footer>
  );
}
