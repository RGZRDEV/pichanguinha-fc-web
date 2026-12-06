import { type FormEvent, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes/paths';

function evaluatePasswordStrength(password: string): {
  score: number;
  label: string;
  checks: { length: boolean; upper: boolean; lower: boolean; numberOrSymbol: boolean };
} {
  const checks = {
    length: password.length >= 10,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    numberOrSymbol: /[\d\W_]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label =
    score <= 1 ? 'Débil' : score === 2 ? 'Media' : score === 3 ? 'Buena' : 'Segura';
  return { score, label, checks };
}

export function RegisterPage() {
  const { authConfigured, register } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim() || !username.trim() || !displayName.trim()) {
      setError('Completa correo, nombre de usuario y nombre visible.');
      return;
    }
    if (strength.score < 4) {
      setError(
        'La contraseña debe tener al menos 10 caracteres, mayúscula, minúscula y número o símbolo.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setError('Las contraseñas no coinciden.');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await register({
        email: email.trim(),
        username: username.trim(),
        displayName: displayName.trim(),
        password,
      });
      navigate(ROUTES.HOME, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo completar el registro.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppPageLayout
      title="Crear cuenta"
      subtitle="Guarda tus equipos favoritos y mantén tu sesión segura en todos tus dispositivos."
      narrow
    >
      <section className="auth-card">
        {!authConfigured && (
          <div className="auth-notice" role="status">
            <strong>Servicio de cuentas en preparación:</strong> una vez desplegado{' '}
            <code>pichanguinha-auth</code>, podrás crear tu cuenta aquí con hashing{' '}
            <code>Argon2id</code> y sesión persistente.
          </div>
        )}

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <form className="auth-form" onSubmit={(e) => void handleSubmit(e)} noValidate>
          <div className="field-group">
            <label htmlFor="reg-email">Correo electrónico</label>
            <input
              id="reg-email"
              type="email"
              autoComplete="email"
              placeholder="tu@correo.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-username">Nombre de usuario</label>
            <input
              id="reg-username"
              type="text"
              autoComplete="username"
              placeholder="hincha_fc"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-display-name">Nombre visible</label>
            <input
              id="reg-display-name"
              type="text"
              autoComplete="name"
              placeholder="Tu nombre"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
            />
          </div>

          <div className="field-group">
            <label htmlFor="reg-password">Contraseña</label>
            <div className="password-field">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Mínimo 10 caracteres"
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

            {password.length > 0 && (
              <div className="strength-box" aria-live="polite">
                <div className="strength-bar">
                  <div
                    className={`strength-fill score-${strength.score}`}
                    style={{ width: `${(strength.score / 4) * 100}%` }}
                  />
                </div>
                <small className="strength-label">Seguridad: {strength.label}</small>
                <ul className="strength-checklist">
                  <li className={strength.checks.length ? 'ok' : ''}>10+ caracteres</li>
                  <li className={strength.checks.upper ? 'ok' : ''}>Una mayúscula</li>
                  <li className={strength.checks.lower ? 'ok' : ''}>Una minúscula</li>
                  <li className={strength.checks.numberOrSymbol ? 'ok' : ''}>Número o símbolo</li>
                </ul>
              </div>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="reg-confirm">Confirmar contraseña</label>
            <input
              id="reg-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit" className="auth-submit-btn" disabled={submitting}>
            {submitting ? 'Creando cuenta...' : 'Registrarme'}
          </button>

          <div className="auth-links-row">
            <span>
              ¿Ya tienes cuenta? <Link to={ROUTES.LOGIN}>Iniciar sesión</Link>
            </span>
          </div>
        </form>
      </section>
    </AppPageLayout>
  );
}

export default RegisterPage;
