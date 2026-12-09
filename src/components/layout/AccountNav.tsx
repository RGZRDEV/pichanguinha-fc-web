import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../routes/paths';
import { ThemeToggle } from './ThemeToggle';

function getInitials(displayName?: string | null, username?: string | null): string {
  const source = (displayName || username || 'PF').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function AccountNav() {
  const { isBootstrapping, isAuthenticated, isAdmin, user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen]);

  useEffect(() => {
    if (!drawerOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [drawerOpen]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      setDrawerOpen(false);
      navigate(ROUTES.HOME);
    } finally {
      setSigningOut(false);
    }
  };

  if (isBootstrapping) {
    return (
      <div className="account-nav" aria-label="Cargando estado de sesión">
        <span className="account-skeleton">Verificando sesión...</span>
      </div>
    );
  }

  const initials = getInitials(user?.displayName, user?.username);

  return (
    <>
      {!isAuthenticated || !user ? (
        <nav className="account-nav account-nav-desktop" aria-label="Acceso de cuenta">
          <NavLink
            to={ROUTES.LOGIN}
            className={({ isActive }) => `account-link ${isActive ? 'active' : ''}`}
          >
            Iniciar sesión
          </NavLink>
          <Link to={ROUTES.REGISTER} className="account-btn primary">
            Crear cuenta
          </Link>
        </nav>
      ) : (
        <nav className="account-nav account-nav-desktop" aria-label="Cuenta de usuario">
          <NavLink
            to={ROUTES.FAVORITES}
            className={({ isActive }) => `account-link ${isActive ? 'active' : ''}`}
          >
            ★ Favoritos
          </NavLink>

          <NavLink
            to={ROUTES.PROFILE}
            className={({ isActive }) => `account-link account-profile-link ${isActive ? 'active' : ''}`}
          >
            <span className="account-user-name">{user.displayName || user.username}</span>
            <span className={`role-pill ${isAdmin ? 'is-admin' : ''}`}>{user.role}</span>
          </NavLink>

          {isAdmin && (
            <NavLink
              to={ROUTES.ADMIN_USERS}
              className={({ isActive }) => `account-link ${isActive ? 'active' : ''}`}
            >
              Admin
            </NavLink>
          )}

          <button
            type="button"
            className="account-btn subtle"
            disabled={signingOut}
            onClick={() => void handleLogout()}
          >
            {signingOut ? 'Saliendo...' : 'Salir'}
          </button>
        </nav>
      )}

      <button
        type="button"
        className={`mobile-drawer-trigger ${isAuthenticated && user ? 'is-avatar' : ''}`}
        aria-label={drawerOpen ? 'Cerrar menú' : 'Abrir menú'}
        aria-expanded={drawerOpen}
        aria-controls="mobile-account-drawer"
        onClick={() => setDrawerOpen((prev) => !prev)}
      >
        {isAuthenticated && user ? (
          <span className="drawer-avatar-initials">{initials}</span>
        ) : (
          <span aria-hidden="true">☰</span>
        )}
      </button>

      {drawerOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="mobile-drawer-backdrop"
            role="presentation"
            onClick={() => setDrawerOpen(false)}
          >
          <aside
            id="mobile-account-drawer"
            className="mobile-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Menú de cuenta y opciones"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mobile-drawer-header">
              {isAuthenticated && user ? (
                <div className="mobile-drawer-user">
                  <span className="drawer-avatar-badge">{initials}</span>
                  <div className="mobile-drawer-user-meta">
                    <strong>{user.displayName || user.username}</strong>
                    <div className="mobile-drawer-user-sub">
                      <span>@{user.username}</span>
                      <span className={`role-pill ${isAdmin ? 'is-admin' : ''}`}>{user.role}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mobile-drawer-user">
                  <span className="brand-dot" />
                  <div className="mobile-drawer-user-meta">
                    <strong>Pichanguinha FC</strong>
                    <span>Cuenta y opciones</span>
                  </div>
                </div>
              )}

              <button
                type="button"
                className="mobile-drawer-close"
                aria-label="Cerrar menú"
                onClick={() => setDrawerOpen(false)}
              >
                ×
              </button>
            </div>

            <div className="mobile-drawer-body">
              <div className="mobile-drawer-section">
                <span className="mobile-drawer-section-title">Cuenta</span>
                {isAuthenticated && user ? (
                  <>
                    <NavLink
                      to={ROUTES.FAVORITES}
                      className={({ isActive }) => `mobile-drawer-link ${isActive ? 'is-active' : ''}`}
                    >
                      <span>★ Mis Favoritos</span>
                    </NavLink>
                    <NavLink
                      to={ROUTES.PROFILE}
                      className={({ isActive }) => `mobile-drawer-link ${isActive ? 'is-active' : ''}`}
                    >
                      <span>Mi Perfil y Seguridad</span>
                    </NavLink>
                    {isAdmin && (
                      <NavLink
                        to={ROUTES.ADMIN_USERS}
                        className={({ isActive }) => `mobile-drawer-link ${isActive ? 'is-active' : ''}`}
                      >
                        <span>Panel de Administración</span>
                      </NavLink>
                    )}
                  </>
                ) : (
                  <>
                    <NavLink
                      to={ROUTES.LOGIN}
                      className={({ isActive }) => `mobile-drawer-link ${isActive ? 'is-active' : ''}`}
                    >
                      <span>Iniciar sesión</span>
                    </NavLink>
                    <NavLink
                      to={ROUTES.REGISTER}
                      className={({ isActive }) => `mobile-drawer-link is-highlight ${isActive ? 'is-active' : ''}`}
                    >
                      <span>Crear cuenta</span>
                    </NavLink>
                  </>
                )}
              </div>

              <div className="mobile-drawer-section">
                <span className="mobile-drawer-section-title">Plataforma</span>
                <NavLink
                  to={ROUTES.CHANGELOG}
                  className={({ isActive }) => `mobile-drawer-link ${isActive ? 'is-active' : ''}`}
                >
                  <span>Novedades y versiones</span>
                </NavLink>
                <a
                  href="https://api.pichanguinha.dev/swagger-ui.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mobile-drawer-link"
                >
                  <span>API Docs (Swagger)</span>
                </a>
              </div>

              <div className="mobile-drawer-section">
                <span className="mobile-drawer-section-title">Apariencia</span>
                <div className="mobile-drawer-theme-row">
                  <span>Tema</span>
                  <ThemeToggle variant="segmented" />
                </div>
              </div>
            </div>

            <div className="mobile-drawer-footer">
              {isAuthenticated && user && (
                <button
                  type="button"
                  className="account-btn danger mobile-drawer-logout"
                  disabled={signingOut}
                  onClick={() => void handleLogout()}
                >
                  {signingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
                </button>
              )}
              <span className="mobile-drawer-version">Web v{__APP_VERSION__}</span>
            </div>
          </aside>
        </div>,
          document.body,
        )}
    </>
  );
}
