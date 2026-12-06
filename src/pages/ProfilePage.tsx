import { Link } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes/paths';

export function ProfilePage() {
  const { user, isAdmin } = useAuth();

  return (
    <AppPageLayout
      title="Mi perfil y seguridad"
      subtitle="Administra tus datos, rol de acceso, sesiones activas y verificación en dos pasos."
    >
      <div className="profile-grid">
        <section className="info-panel">
          <div className="info-panel-head">
            <h2>Datos de la cuenta</h2>
            <span className={`role-pill ${isAdmin ? 'is-admin' : ''}`}>
              Rol: {user?.role ?? 'USER'}
            </span>
          </div>

          <dl className="profile-dl">
            <div>
              <dt>Nombre visible</dt>
              <dd>{user?.displayName ?? '—'}</dd>
            </div>
            <div>
              <dt>Usuario</dt>
              <dd>@{user?.username ?? '—'}</dd>
            </div>
            <div>
              <dt>Correo</dt>
              <dd>{user?.email ?? '—'}</dd>
            </div>
            <div>
              <dt>Verificación 2FA</dt>
              <dd>{user?.totpEnabled ? 'Activa (TOTP)' : 'Desactivada'}</dd>
            </div>
          </dl>
        </section>

        <section className="info-panel">
          <div className="info-panel-head">
            <h2>Sesiones activas y 2FA</h2>
          </div>
          <p className="info-panel-copy">
            Tu sesión se mantiene segura mediante cookies <code>HttpOnly; SameSite=Lax</code> y
            rotación automática de Refresh Tokens. Próximamente verás aquí la lista de dispositivos
            conectados, el cambio de contraseña y la configuración de 2FA con código QR.
          </p>
          <div className="info-panel-actions">
            <Link to={ROUTES.FAVORITES} className="account-btn subtle">
              ★ Ver mis favoritos
            </Link>
            {isAdmin && (
              <Link to={ROUTES.ADMIN_USERS} className="account-btn primary">
                Ir al panel de administración
              </Link>
            )}
          </div>
        </section>
      </div>
    </AppPageLayout>
  );
}

export default ProfilePage;
