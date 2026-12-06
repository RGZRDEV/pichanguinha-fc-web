import { Link } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes/paths';

export function AdminUsersPage() {
  const { user } = useAuth();

  return (
    <AppPageLayout
      title="Administración de usuarios"
      subtitle={`Sesión administrativa activa (${user?.email ?? user?.username ?? 'ADMIN'}).`}
    >
      <section className="info-panel">
        <div className="info-panel-head">
          <h2>Gestión de cuentas y roles</h2>
          <Link to={ROUTES.PROFILE} className="account-btn subtle">
            Volver a mi perfil
          </Link>
        </div>
        <p className="info-panel-copy">
          Esta vista exclusiva para rol <strong>ADMIN</strong> se conectará con{' '}
          <code>GET /auth-api/v1/admin/users</code> para buscar cuentas, paginar registros, cambiar
          roles (<code>USER</code> ↔ <code>ADMIN</code>) y activar o suspender accesos.
        </p>
      </section>
    </AppPageLayout>
  );
}

export default AdminUsersPage;
