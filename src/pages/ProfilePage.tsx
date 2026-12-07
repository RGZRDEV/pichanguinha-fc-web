import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { ROUTES } from '../routes/paths';
import { authApi } from '../services/authApi';
import type { SessionInfo } from '../types/auth';

const COMPETITION_OPTIONS = [
  { code: '', label: 'Sin preferencia' },
  { code: 'PL', label: 'Premier League (PL)' },
  { code: 'CLI', label: 'Copa Libertadores (CLI)' },
  { code: 'CHI', label: 'Liga de Primera Chile (CHI)' },
  { code: 'ARG', label: 'Liga Profesional Argentina (ARG)' },
  { code: 'MLS', label: 'MLS (MLS)' },
  { code: 'PD', label: 'LaLiga (PD)' },
  { code: 'CL', label: 'Champions League (CL)' },
  { code: 'SA', label: 'Serie A (SA)' },
  { code: 'BL1', label: 'Bundesliga (BL1)' },
];

function summarizeUserAgent(ua: string | null): string {
  if (!ua || !ua.trim()) return 'Dispositivo o navegador web';
  const browser = ua.includes('Edg/')
    ? 'Microsoft Edge'
    : ua.includes('Chrome/') && !ua.includes('Chromium')
    ? 'Chrome'
    : ua.includes('Safari/') && !ua.includes('Chrome/')
    ? 'Safari'
    : ua.includes('Firefox/')
    ? 'Firefox'
    : 'Navegador';
  const os = ua.includes('iPhone') || ua.includes('iPad')
    ? 'iOS'
    : ua.includes('Android')
    ? 'Android'
    : ua.includes('Mac OS X')
    ? 'macOS'
    : ua.includes('Windows')
    ? 'Windows'
    : ua.includes('Linux')
    ? 'Linux'
    : '';
  return os ? `${browser} en ${os}` : browser;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('es-CL', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ProfilePage() {
  const { user, isAdmin, authConfigured, updateUserProfile, logoutAll } = useAuth();
  const navigate = useNavigate();

  // Perfil editable
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [preferredCompetitionCode, setPreferredCompetitionCode] = useState(
    user?.preferredCompetitionCode ?? ''
  );
  const [bio, setBio] = useState(user?.bio ?? '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ text: string; isError: boolean } | null>(
    null
  );

  // Cambio de contraseña
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMessage, setPasswordMessage] = useState<{ text: string; isError: boolean } | null>(
    null
  );

  // Sesiones activas
  const [sessions, setSessions] = useState<SessionInfo[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [closingAll, setClosingAll] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName ?? '');
    setPreferredCompetitionCode(user?.preferredCompetitionCode ?? '');
    setBio(user?.bio ?? '');
  }, [user?.displayName, user?.preferredCompetitionCode, user?.bio]);

  const loadSessions = useCallback(async () => {
    if (!authConfigured) {
      setSessions([]);
      return;
    }
    setLoadingSessions(true);
    setSessionsError(null);
    try {
      const list = await authApi.listSessions();
      setSessions(list);
    } catch (err) {
      setSessionsError(err instanceof Error ? err.message : 'No se pudieron cargar tus sesiones.');
    } finally {
      setLoadingSessions(false);
    }
  }, [authConfigured]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleSaveProfile = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const trimmedName = displayName.trim();
    if (trimmedName.length < 2) {
      setProfileMessage({
        text: 'El nombre visible debe tener al menos 2 caracteres.',
        isError: true,
      });
      return;
    }

    setSavingProfile(true);
    setProfileMessage(null);
    try {
      const updated = await authApi.updateProfile({
        displayName: trimmedName,
        bio: bio.trim() ? bio.trim() : null,
        preferredCompetitionCode: preferredCompetitionCode || null,
      });
      updateUserProfile(updated);
      setProfileMessage({ text: 'Perfil actualizado correctamente.', isError: false });
    } catch (err) {
      setProfileMessage({
        text: err instanceof Error ? err.message : 'No se pudo guardar el perfil.',
        isError: true,
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      setPasswordMessage({
        text: 'Ingresa tu contraseña actual y la nueva contraseña.',
        isError: true,
      });
      return;
    }
    if (
      newPassword.length < 10 ||
      !/[A-Z]/.test(newPassword) ||
      !/[a-z]/.test(newPassword) ||
      !/[\d\W_]/.test(newPassword)
    ) {
      setPasswordMessage({
        text: 'La nueva contraseña debe tener 10+ caracteres, mayúscula, minúscula y número o símbolo.',
        isError: true,
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPasswordMessage({ text: 'Las contraseñas nuevas no coinciden.', isError: true });
      return;
    }

    setSavingPassword(true);
    setPasswordMessage(null);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPasswordMessage({
        text: 'Contraseña actualizada. Tus sesiones previas fueron revocadas por seguridad.',
        isError: false,
      });
      void loadSessions();
    } catch (err) {
      setPasswordMessage({
        text: err instanceof Error ? err.message : 'No se pudo cambiar la contraseña.',
        isError: true,
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setRevokingId(sessionId);
    setSessionsError(null);
    try {
      await authApi.revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    } catch (err) {
      setSessionsError(err instanceof Error ? err.message : 'No se pudo revocar la sesión.');
    } finally {
      setRevokingId(null);
    }
  };

  const handleLogoutAll = async () => {
    setClosingAll(true);
    try {
      await logoutAll();
      navigate(ROUTES.LOGIN, { replace: true });
    } finally {
      setClosingAll(false);
    }
  };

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

          <form className="auth-form" onSubmit={(e) => void handleSaveProfile(e)} noValidate>
            <div className="field-group">
              <label htmlFor="profile-display-name">Nombre visible</label>
              <input
                id="profile-display-name"
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="profile-league">Liga preferida</label>
              <select
                id="profile-league"
                value={preferredCompetitionCode}
                onChange={(e) => setPreferredCompetitionCode(e.target.value)}
              >
                {COMPETITION_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="profile-bio">
                Biografía <small className="field-counter">({bio.length}/240)</small>
              </label>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={240}
                placeholder="Cuéntanos de qué equipo eres hincha..."
                value={bio}
                onChange={(e) => setBio(e.target.value)}
              />
            </div>

            {profileMessage && (
              <div
                className={profileMessage.isError ? 'auth-error' : 'auth-success'}
                role={profileMessage.isError ? 'alert' : 'status'}
              >
                {profileMessage.text}
              </div>
            )}

            <button type="submit" className="auth-submit-btn" disabled={savingProfile}>
              {savingProfile ? 'Guardando...' : 'Guardar cambios'}
            </button>
          </form>
        </section>

        <section className="info-panel">
          <div className="info-panel-head">
            <h2>Cambiar contraseña</h2>
          </div>

          <form className="auth-form" onSubmit={(e) => void handleChangePassword(e)} noValidate>
            <div className="field-group">
              <label htmlFor="pwd-current">Contraseña actual</label>
              <input
                id="pwd-current"
                type="password"
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="pwd-new">Nueva contraseña</label>
              <input
                id="pwd-new"
                type="password"
                autoComplete="new-password"
                placeholder="Mínimo 10 caracteres"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </div>

            <div className="field-group">
              <label htmlFor="pwd-confirm">Confirmar nueva contraseña</label>
              <input
                id="pwd-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
              />
            </div>

            {passwordMessage && (
              <div
                className={passwordMessage.isError ? 'auth-error' : 'auth-success'}
                role={passwordMessage.isError ? 'alert' : 'status'}
              >
                {passwordMessage.text}
              </div>
            )}

            <button type="submit" className="auth-submit-btn" disabled={savingPassword}>
              {savingPassword ? 'Actualizando...' : 'Actualizar contraseña'}
            </button>
          </form>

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

      <section className="info-panel">
        <div className="info-panel-head">
          <div>
            <h2>Sesiones activas</h2>
            <p className="info-panel-copy">
              Cada dispositivo mantiene una cookie <code>HttpOnly; SameSite=Lax</code> rotatoria.
              Puedes cerrar sesiones individuales o revocar todos tus dispositivos.
            </p>
          </div>
          {authConfigured && (
            <div className="info-panel-actions">
              <button
                type="button"
                className="account-btn subtle"
                disabled={loadingSessions}
                onClick={() => void loadSessions()}
              >
                {loadingSessions ? 'Actualizando...' : '↻ Actualizar'}
              </button>
              <button
                type="button"
                className="account-btn danger"
                disabled={closingAll}
                onClick={() => void handleLogoutAll()}
              >
                {closingAll ? 'Cerrando...' : 'Cerrar todas las sesiones'}
              </button>
            </div>
          )}
        </div>

        {!authConfigured && (
          <div className="auth-notice" role="status">
            Configura <code>VITE_AUTH_API_BASE_URL</code> para administrar tus sesiones activas en
            vivo contra <code>pichanguinha-auth</code>.
          </div>
        )}

        {sessionsError && (
          <div className="auth-error" role="alert">
            {sessionsError}
          </div>
        )}

        {authConfigured && !loadingSessions && sessions.length === 0 && !sessionsError && (
          <p className="info-panel-copy">No hay sesiones activas registradas en este momento.</p>
        )}

        {sessions.length > 0 && (
          <ul className="sessions-list">
            {sessions.map((session) => (
              <li key={session.id} className="session-row">
                <div className="session-meta">
                  <div className="session-title-line">
                    <strong>{summarizeUserAgent(session.userAgent)}</strong>
                    {session.current && <span className="session-badge-current">Sesión actual</span>}
                  </div>
                  <small>
                    IP: {session.ipAddress ?? '—'} · Iniciada: {formatDateTime(session.createdAt)} ·
                    Expira: {formatDateTime(session.expiresAt)}
                  </small>
                </div>

                <button
                  type="button"
                  className="account-btn subtle"
                  disabled={revokingId === session.id}
                  onClick={() => void handleRevokeSession(session.id)}
                >
                  {revokingId === session.id ? 'Revocando...' : 'Revocar'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppPageLayout>
  );
}

export default ProfilePage;
