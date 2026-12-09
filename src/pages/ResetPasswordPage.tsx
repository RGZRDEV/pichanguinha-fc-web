import { ArrowLeft } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { ROUTES } from '../routes/paths';
import { authApi } from '../services/authApi';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token')?.trim() ?? '';

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!token) {
      setError('El enlace de recuperación es inválido o está incompleto.');
      return;
    }
    if (newPassword.length < 10) {
      setError('La nueva contraseña debe tener al menos 10 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await authApi.resetPassword(token, newPassword);
      setCompleted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar la contraseña.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppPageLayout
      title="Restablecer contraseña"
      subtitle="Define una nueva contraseña segura para tu cuenta."
      narrow
    >
      <section className="auth-card">
        {!token && (
          <div className="auth-error" role="alert">
            No encontramos el token de recuperación en la URL. Solicita un nuevo enlace.
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {completed ? (
          <div className="auth-success" role="status">
            <p>Tu contraseña ha sido actualizada. Ya puedes iniciar sesión con tu nueva clave.</p>
            <div className="auth-cta-row">
              <Link to={ROUTES.LOGIN} className="auth-submit-btn auth-submit-link">
                Ir a iniciar sesión
              </Link>
            </div>
          </div>
        ) : (
          <form className="auth-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
            <div className="field-group">
              <label htmlFor="reset-password">Nueva contraseña</label>
              <input
                id="reset-password"
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo 10 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
              <small className="auth-helper">
                Usa al menos 10 caracteres, incluyendo mayúscula, minúscula y número o símbolo.
              </small>
            </div>

            <div className="field-group">
              <label htmlFor="reset-confirm">Confirmar nueva contraseña</label>
              <input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                placeholder="Repite la contraseña"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="auth-submit-btn" disabled={submitting || !token}>
              {submitting ? 'Guardando...' : 'Actualizar contraseña'}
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

export default ResetPasswordPage;
