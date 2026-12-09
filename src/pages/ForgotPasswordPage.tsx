import { ArrowLeft } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes/paths';
import { authApi } from '../services/authApi';

export function ForgotPasswordPage() {
  const { authConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Ingresa el correo electrónico asociado a tu cuenta.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSubmittedMessage(null);
    try {
      await authApi.forgotPassword(email.trim());
      setSubmittedMessage(
        'Si existe una cuenta asociada a ese correo, enviaremos las instrucciones para restablecer tu contraseña.'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo procesar la solicitud.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppPageLayout
      title="Recuperar contraseña"
      subtitle="Te enviaremos un enlace temporal para definir una nueva clave."
      narrow
    >
      <section className="auth-card">
        {!authConfigured && (
          <div className="auth-notice" role="status">
            <strong>Recuperación de cuenta en preparación:</strong> se habilitará al desplegar{' '}
            <code>pichanguinha-auth</code>.
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {submittedMessage ? (
          <div className="auth-success" role="status">
            <p>{submittedMessage}</p>
            <div className="auth-links-row">
              <Link to={ROUTES.LOGIN} className="ui-inline-btn">
                <ArrowLeft size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Volver a iniciar sesión</span>
              </Link>
            </div>
          </div>
        ) : (
          <form className="auth-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
            <div className="field-group">
              <label htmlFor="forgot-email">Correo electrónico</label>
              <input
                id="forgot-email"
                type="email"
                autoComplete="email"
                placeholder="tu@correo.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="auth-submit-btn" disabled={submitting}>
              {submitting ? 'Enviando...' : 'Enviar enlace de recuperación'}
            </button>

            <div className="auth-links-row">
              <Link to={ROUTES.LOGIN} className="ui-inline-btn">
                <ArrowLeft size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Volver a iniciar sesión</span>
              </Link>
            </div>
          </form>
        )}
      </section>
    </AppPageLayout>
  );
}

export default ForgotPasswordPage;
