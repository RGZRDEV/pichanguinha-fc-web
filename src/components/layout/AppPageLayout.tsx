import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '../../routes/paths';
import { AccountNav } from './AccountNav';
import { AppFooter } from './AppFooter';
import { ThemeToggle } from './ThemeToggle';

interface AppPageLayoutProps {
  title: string;
  subtitle?: string;
  narrow?: boolean;
  children: ReactNode;
}

export function AppPageLayout({
  title,
  subtitle,
  narrow = false,
  children,
}: AppPageLayoutProps) {
  return (
    <div className="page-shell">
      <a href="#main-content" className="skip-link">
        Saltar al contenido
      </a>

      <header className="page-topbar">
        <div className="page-topbar-left">
          <Link to={ROUTES.HOME} className="brand-identity brand-link">
            <span className="brand-dot" />
            <div>
              <span className="page-brand-title">Pichanguinha FC</span>
              <span className="brand-subtitle">Live Match Center</span>
            </div>
          </Link>

          <Link to={ROUTES.HOME} className="back-dashboard-link">
            <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Marcadores en vivo</span>
          </Link>
        </div>

        <div className="page-topbar-right">
          <ThemeToggle />
          <AccountNav />
        </div>
      </header>

      <main id="main-content" className={`page-main ${narrow ? 'is-narrow' : ''}`}>
        <div className="page-header">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {children}
      </main>

      <AppFooter />
    </div>
  );
}
