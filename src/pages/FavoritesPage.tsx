import { Link } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes/paths';

export function FavoritesPage() {
  const { user } = useAuth();

  return (
    <AppPageLayout
      title="Mis equipos favoritos"
      subtitle={`Seguimiento personalizado para ${user?.displayName ?? user?.username ?? 'tu cuenta'}.`}
    >
      <section className="info-panel">
        <div className="info-panel-head">
          <h2>Marcadores y agenda de tus clubes</h2>
          <Link to={ROUTES.HOME} className="account-btn primary">
            Explorar ligas y partidos
          </Link>
        </div>
        <p className="info-panel-copy">
          Esta ruta ya está protegida por sesión persistente. En cuanto activemos{' '}
          <code>pichanguinha-auth</code> y el módulo de favoritos en <code>pichanguinha-fc</code>,
          podrás marcar clubes con <strong>★</strong> desde cualquier tabla de posiciones o partido y
          seguir aquí sus encuentros en vivo y próximos compromisos.
        </p>
      </section>
    </AppPageLayout>
  );
}

export default FavoritesPage;
