import type { ReactNode } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ROUTES } from '../../routes/paths';
import { AccountNav } from './AccountNav';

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
            ← Marcadores en vivo
          </Link>

          <NavLink
            to={ROUTES.CHANGELOG}
            className={({ isActive }) => `back-dashboard-link ${isActive ? 'is-active' : ''}`}
          >
            Novedades
          </NavLink>
        </div>

        <AccountNav />
      </header>

      <main className={`page-main ${narrow ? 'is-narrow' : ''}`}>
        <div className="page-header">
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {children}
      </main>
    </div>
  );
}
