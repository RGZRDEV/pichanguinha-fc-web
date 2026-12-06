import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { ROUTES } from '../../routes/paths';

export function AccountNav() {
  const { isBootstrapping, isAuthenticated, isAdmin, user, logout } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const navigate = useNavigate();

  if (isBootstrapping) {
    return (
      <div className="account-nav" aria-label="Cargando estado de sesión">
        <span className="account-skeleton">Verificando sesión...</span>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return (
      <nav className="account-nav" aria-label="Acceso de cuenta">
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
    );
  }

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate(ROUTES.HOME);
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <nav className="account-nav" aria-label="Cuenta de usuario">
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
  );
}
