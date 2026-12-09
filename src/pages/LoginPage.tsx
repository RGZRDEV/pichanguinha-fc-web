import { ArrowLeft } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { ROUTES, resolveReturnPath } from '../routes/paths';

export function LoginPage() {
  const { authConfigured, login, verifyTwoFactor } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const destination = resolveReturnPath(location.state);

  const handleCredentialsSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      setError('Ingresa tu correo o usuario y tu contraseña.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const res = await login({ identifier: identifier.trim(), password });
      if (res.requiresTwoFactor && res.challengeToken) {
        setChallengeToken(res.challengeToken);
        return;
      }
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo iniciar sesión.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTwoFactorSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!challengeToken || !twoFactorCode.trim()) {
      setError('Ingresa el código de 6 dígitos o uno de tus códigos de respaldo.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await verifyTwoFactor({
        challengeToken,
        code: twoFactorCode.trim(),
      });
      navigate(destination, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Código de verificación inválido.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppPageLayout
      title={challengeToken ? 'Verificación en dos pasos' : 'Iniciar sesión'}
      subtitle="Accede a tus equipos favoritos, perfil y sesiones activas."
      narrow
    >
      <section className="auth-card">
        {!authConfigured && (
          <div className="auth-notice" role="status">
            <strong>Servicio de cuentas en preparación:</strong> las rutas y sesiones persistentes
            ya están integradas. En la siguiente fase conectaremos el microservicio{' '}
            <code>pichanguinha-auth</code>.
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {challengeToken ? (
          <form className="auth-form" onSubmit={(e) => void handleTwoFactorSubmit(e)} noValidate>
            <p className="auth-helper">
              Ingresa el código de 6 dígitos de tu aplicación autenticadora o un código de respaldo.
            </p>

            <div className="field-group">
              <label htmlFor="login-2fa-code">Código de verificación</label>
              <input
                id="login-2fa-code"
                type="text"
                inputMode="text"
                autoComplete="one-time-code"
                placeholder="123456 o ABCD-EFGH"
                value={twoFactorCode}
                onChange={(e) => setTwoFactorCode(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="auth-submit-btn" disabled={submitting}>
              {submitting ? 'Verificando...' : 'Confirmar e ingresar'}
            </button>

            <div className="auth-links-row">
              <button
                type="button"
                className="text-link-btn ui-inline-btn"
                onClick={() => {
                  setChallengeToken(null);
                  setTwoFactorCode('');
                  setError(null);
                }}
              >
                <ArrowLeft size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Volver a correo y contraseña</span>
              </button>
            </div>
          </form>
        ) : (
          <form className="auth-form" onSubmit={(e) => void handleCredentialsSubmit(e)} noValidate>
            <div className="field-group">
              <label htmlFor="login-identifier">Correo electrónico o usuario</label>
              <input
                id="login-identifier"
                type="text"
                autoComplete="username"
                placeholder="tu@correo.com o tu_usuario"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="login-password">Contraseña</label>
              <div className="password-field">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? 'Ocultar' : 'Ver'}
                </button>
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={submitting}>
              {submitting ? 'Ingresando...' : 'Iniciar sesión'}
            </button>

            <div className="auth-links-row">
              <Link to={ROUTES.FORGOT_PASSWORD}>¿Olvidaste tu contraseña?</Link>
              <span>
                ¿No tienes cuenta? <Link to={ROUTES.REGISTER}>Crear cuenta</Link>
              </span>
            </div>
          </form>
        )}
      </section>
    </AppPageLayout>
  );
}

export default LoginPage;
