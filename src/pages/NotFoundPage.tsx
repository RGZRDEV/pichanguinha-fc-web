import { Link } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { ROUTES } from '../routes/paths';

export function NotFoundPage() {
  return (
    <AppPageLayout
      title="Página no encontrada"
      subtitle="La ruta que intentaste abrir no existe o fue movida."
      narrow
    >
      <section className="auth-card not-found-card">
        <p className="info-panel-copy">
          Puedes volver al tablero principal para seguir los partidos y tablas en vivo.
        </p>
        <Link to={ROUTES.HOME} className="account-btn primary">
          Volver al marcador en vivo
        </Link>
      </section>
    </AppPageLayout>
  );
}

export default NotFoundPage;
