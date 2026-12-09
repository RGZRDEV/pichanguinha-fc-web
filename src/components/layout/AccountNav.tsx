import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Menu,
  Shield,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../routes/paths';
import { ThemeToggle } from './ThemeToggle';
import { TimeFormatToggle } from './TimeFormatToggle';

function getInitials(displayName?: string | null, username?: string | null): string {
  const source = (displayName || username || 'PF').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

interface GroupedMenuSectionsProps {
  isAuthenticated: boolean;
  isAdmin: boolean;
  isUserPresent: boolean;
  variant: 'desktop' | 'mobile';
}

function GroupedMenuSections({
  isAuthenticated,
  isAdmin,
  isUserPresent,
  variant,
}: GroupedMenuSectionsProps) {
  const itemClass = ({ isActive }: { isActive: boolean }) =>
    `${variant === 'desktop' ? 'account-menu-item' : 'mobile-drawer-link'} ${
      isActive ? 'is-active' : ''
    }`;

  return (
    <>
      <div className="drawer-group-section">
        <span className="mobile-drawer-section-title">Cuenta</span>
        <div className="drawer-group-card">
          {isAuthenticated && isUserPresent ? (
            <>
              <NavLink to={ROUTES.FAVORITES} className={itemClass}>
                <span className="ui-inline-btn">
                  <Star size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span>Mis Favoritos</span>
                </span>
              </NavLink>
              <NavLink to={ROUTES.PROFILE} className={itemClass}>
                <span className="ui-inline-btn">
                  <User size={14} strokeWidth={2.1} aria-hidden="true" />
                  <span>Mi Perfil y Seguridad</span>
                </span>
              </NavLink>
              {isAdmin && (
                <NavLink to={ROUTES.ADMIN_USERS} className={itemClass}>
                  <span className="ui-inline-btn">
                    <Shield size={14} strokeWidth={2.1} aria-hidden="true" />
                    <span>Panel de Administración</span>
                  </span>
                </NavLink>
              )}
            </>
          ) : (
            <>
              <NavLink to={ROUTES.LOGIN} className={itemClass}>
                <span>Iniciar sesión</span>
              </NavLink>
              <NavLink
                to={ROUTES.REGISTER}
                className={({ isActive }) =>
                  `${variant === 'desktop' ? 'account-menu-item' : 'mobile-drawer-link'} is-highlight ${
                    isActive ? 'is-active' : ''
                  }`
                }
              >
                <span>Crear cuenta</span>
              </NavLink>
            </>
          )}
        </div>
      </div>

      <div className="drawer-group-section">
        <span className="mobile-drawer-section-title">Plataforma</span>
        <div className="drawer-group-card">
          <NavLink to={ROUTES.CHANGELOG} className={itemClass}>
            <span className="ui-inline-btn">
              <Sparkles size={14} strokeWidth={2.1} aria-hidden="true" />
              <span>Novedades y versiones</span>
            </span>
          </NavLink>
          <a
            href="https://api.pichanguinha.dev/swagger-ui.html"
            target="_blank"
            rel="noopener noreferrer"
            className={variant === 'desktop' ? 'account-menu-item' : 'mobile-drawer-link'}
          >
            <span className="ui-inline-btn">
              <BookOpen size={14} strokeWidth={2.1} aria-hidden="true" />
              <span>API Docs (Swagger)</span>
            </span>
          </a>
        </div>
      </div>

      <div className="drawer-group-section">
        <span className="mobile-drawer-section-title">Preferencias</span>
        <div className="drawer-group-card">
          <div className="drawer-pref-row">
            <span>Tema</span>
            <ThemeToggle variant="segmented" />
          </div>
          <div className="drawer-pref-row">
            <span>Horario</span>
            <TimeFormatToggle compact />
          </div>
        </div>
      </div>
    </>
  );
}

export function AccountNav() {
  const { isBootstrapping, isAuthenticated, isAdmin, user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const desktopWrapRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    setDrawerOpen(false);
    setDesktopMenuOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!drawerOpen && !desktopMenuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setDesktopMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [drawerOpen, desktopMenuOpen]);

  useEffect(() => {
    if (!desktopMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      if (desktopWrapRef.current && !desktopWrapRef.current.contains(e.target as Node)) {
        setDesktopMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [desktopMenuOpen]);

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
      setDesktopMenuOpen(false);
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
        <div ref={desktopWrapRef} className="account-nav account-nav-desktop account-dropdown-wrap">
          <NavLink
            to={ROUTES.FAVORITES}
            className={({ isActive }) => `account-link account-quick-fav ui-inline-btn ${isActive ? 'active' : ''}`}
          >
            <Star size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Favoritos</span>
          </NavLink>

          <button
            type="button"
            className={`account-dropdown-trigger ${desktopMenuOpen ? 'is-open' : ''}`}
            aria-label="Menú de cuenta en escritorio"
            aria-expanded={desktopMenuOpen}
            aria-haspopup="menu"
            onClick={() => setDesktopMenuOpen((prev) => !prev)}
          >
            <span className="account-trigger-avatar">{initials}</span>
            <span className="account-user-name">{user.displayName || user.username}</span>
            <span className={`role-pill ${isAdmin ? 'is-admin' : ''}`}>{user.role}</span>
            <span className="account-trigger-chevron" aria-hidden="true">
              {desktopMenuOpen ? (
                <ChevronUp size={13} strokeWidth={2.3} aria-hidden="true" />
              ) : (
                <ChevronDown size={13} strokeWidth={2.3} aria-hidden="true" />
              )}
            </span>
          </button>

          {desktopMenuOpen && (
            <div
              className="account-desktop-dropdown"
              role="region"
              aria-label="Opciones de cuenta"
            >
              <div className="account-desktop-dropdown-head">
                <span className="drawer-avatar-badge">{initials}</span>
                <div className="mobile-drawer-user-meta">
                  <strong>{user.displayName || user.username}</strong>
                  <div className="mobile-drawer-user-sub">
                    <span>@{user.username}</span>
                    <span className={`role-pill ${isAdmin ? 'is-admin' : ''}`}>{user.role}</span>
                  </div>
                </div>
              </div>

              <div className="account-desktop-dropdown-body">
                <GroupedMenuSections
                  isAuthenticated={isAuthenticated}
                  isAdmin={isAdmin}
                  isUserPresent={Boolean(user)}
                  variant="desktop"
                />
              </div>

              <div className="account-desktop-dropdown-foot">
                <button
                  type="button"
                  className="account-btn danger mobile-drawer-logout"
                  disabled={signingOut}
                  onClick={() => void handleLogout()}
                >
                  {signingOut ? 'Cerrando sesión...' : 'Cerrar sesión'}
                </button>
                <span className="mobile-drawer-version">Web v{__APP_VERSION__}</span>
              </div>
            </div>
          )}
        </div>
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
          <Menu size={18} strokeWidth={2.1} aria-hidden="true" />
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
                  <X size={18} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>

              <div className="mobile-drawer-body">
                <GroupedMenuSections
                  isAuthenticated={isAuthenticated}
                  isAdmin={isAdmin}
                  isUserPresent={Boolean(user)}
                  variant="mobile"
                />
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
