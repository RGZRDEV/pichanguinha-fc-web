import { RefreshCw, Star } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Link, useNavigate } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { TimeFormatToggle } from '../components/layout/TimeFormatToggle';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { useToast } from '../context/ToastContext';
import { ROUTES } from '../routes/paths';
import { authApi } from '../services/authApi';
import type { SessionInfo, TimeFormat, TwoFactorSetupResponse } from '../types/auth';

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

function formatDateTime(iso: string, timeFormat: TimeFormat = '24h'): string {
  try {
    return new Intl.DateTimeFormat('es-CL', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: timeFormat === '12h',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function ProfilePage() {
  const { user, isAdmin, authConfigured, updateUserProfile, logoutAll } = useAuth();
  const { timeFormat } = usePreferences();
  const { pushToast } = useToast();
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

  // Verificación en dos pasos (2FA TOTP)
  const [totpEnabled, setTotpEnabled] = useState(user?.totpEnabled ?? false);
  const [remainingRecoveryCodes, setRemainingRecoveryCodes] = useState<number | null>(null);
  const [totpSetup, setTotpSetup] = useState<TwoFactorSetupResponse | null>(null);
  const [totpQrDataUrl, setTotpQrDataUrl] = useState<string | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [totpManagePassword, setTotpManagePassword] = useState('');
  const [totpManageCode, setTotpManageCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [totpBusy, setTotpBusy] = useState(false);
  const [totpMessage, setTotpMessage] = useState<{ text: string; isError: boolean } | null>(null);

  useEffect(() => {
    setDisplayName(user?.displayName ?? '');
    setPreferredCompetitionCode(user?.preferredCompetitionCode ?? '');
    setBio(user?.bio ?? '');
    setTotpEnabled(user?.totpEnabled ?? false);
  }, [user?.displayName, user?.preferredCompetitionCode, user?.bio, user?.totpEnabled]);

  useEffect(() => {
    if (!authConfigured) return;
    let cancelled = false;
    void authApi
      .getTwoFactorStatus()
      .then((res) => {
        if (cancelled) return;
        setTotpEnabled(res.totpEnabled);
        setRemainingRecoveryCodes(res.remainingRecoveryCodes);
      })
      .catch(() => {
        // Fallback silencioso al valor conocido en user.totpEnabled
      });
    return () => {
      cancelled = true;
    };
  }, [authConfigured]);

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
      pushToast({ variant: 'success', title: 'Perfil actualizado' });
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
      pushToast({ variant: 'success', title: 'Contraseña actualizada' });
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
      pushToast({ variant: 'info', title: 'Sesión revocada correctamente' });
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

  const handleStartTwoFactorSetup = async () => {
    setTotpBusy(true);
    setTotpMessage(null);
    setRecoveryCodes(null);
    try {
      const setup = await authApi.setupTwoFactor();
      const qrDataUrl = await QRCode.toDataURL(setup.otpauthUri, { width: 200, margin: 2 });
      setTotpSetup(setup);
      setTotpQrDataUrl(qrDataUrl);
      setTotpVerifyCode('');
    } catch (err) {
      setTotpMessage({
        text: err instanceof Error ? err.message : 'No se pudo iniciar la configuración de 2FA.',
        isError: true,
      });
    } finally {
      setTotpBusy(false);
    }
  };

  const handleEnableTwoFactor = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!totpVerifyCode.trim()) {
      setTotpMessage({ text: 'Ingresa el código de 6 dígitos generado por tu app.', isError: true });
      return;
    }
    setTotpBusy(true);
    setTotpMessage(null);
    try {
      const res = await authApi.enableTwoFactor(totpVerifyCode.trim());
      setTotpEnabled(res.totpEnabled);
      setRemainingRecoveryCodes(res.recoveryCodes.length);
      setRecoveryCodes(res.recoveryCodes);
      setTotpSetup(null);
      setTotpQrDataUrl(null);
      setTotpVerifyCode('');
      if (user) {
        updateUserProfile({ ...user, totpEnabled: true });
      }
      setTotpMessage({
        text: 'Verificación en dos pasos activada. Guarda tus códigos de respaldo en un lugar seguro.',
        isError: false,
      });
    } catch (err) {
      setTotpMessage({
        text: err instanceof Error ? err.message : 'Código TOTP inválido o expirado.',
        isError: true,
      });
    } finally {
      setTotpBusy(false);
    }
  };

  const handleRegenerateRecoveryCodes = async () => {
    if (!totpManagePassword || !totpManageCode.trim()) {
      setTotpMessage({
        text: 'Ingresa tu contraseña de cuenta y un código TOTP o de respaldo para regenerar.',
        isError: true,
      });
      return;
    }
    setTotpBusy(true);
    setTotpMessage(null);
    try {
      const res = await authApi.regenerateRecoveryCodes({
        currentPassword: totpManagePassword,
        code: totpManageCode.trim(),
      });
      setRecoveryCodes(res.recoveryCodes);
      setRemainingRecoveryCodes(res.recoveryCodes.length);
      setTotpManageCode('');
      setTotpMessage({
        text: 'Se generaron 8 nuevos códigos de respaldo. Los anteriores quedaron invalidados.',
        isError: false,
      });
    } catch (err) {
      setTotpMessage({
        text: err instanceof Error ? err.message : 'No se pudieron regenerar los códigos.',
        isError: true,
      });
    } finally {
      setTotpBusy(false);
    }
  };

  const handleDisableTwoFactor = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!totpManagePassword || !totpManageCode.trim()) {
      setTotpMessage({
        text: 'Ingresa tu contraseña de cuenta y un código TOTP o de respaldo para desactivar 2FA.',
        isError: true,
      });
      return;
    }
    setTotpBusy(true);
    setTotpMessage(null);
    try {
      await authApi.disableTwoFactor({
        currentPassword: totpManagePassword,
        code: totpManageCode.trim(),
      });
      setTotpEnabled(false);
      setRemainingRecoveryCodes(0);
      setRecoveryCodes(null);
      setTotpManagePassword('');
      setTotpManageCode('');
      if (user) {
        updateUserProfile({ ...user, totpEnabled: false });
      }
      setTotpMessage({ text: 'Verificación en dos pasos desactivada.', isError: false });
    } catch (err) {
      setTotpMessage({
        text: err instanceof Error ? err.message : 'No se pudo desactivar 2FA.',
        isError: true,
      });
    } finally {
      setTotpBusy(false);
    }
  };

  const handleCopyRecoveryCodes = async () => {
    if (!recoveryCodes || recoveryCodes.length === 0) return;
    try {
      await navigator.clipboard.writeText(recoveryCodes.join('\n'));
      setTotpMessage({ text: 'Códigos de respaldo copiados al portapapeles.', isError: false });
      pushToast({ variant: 'success', title: 'Códigos de respaldo copiados' });
    } catch {
      setTotpMessage({ text: 'No se pudo copiar automáticamente; guárdalos manualmente.', isError: true });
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

            <div className="profile-prefs-box" aria-label="Preferencias de visualización">
              <div className="profile-pref-row">
                <div>
                  <strong>Formato horario</strong>
                  <small>Aplicado a partidos, eventos y sesiones</small>
                </div>
                <TimeFormatToggle compact />
              </div>
              <div className="profile-pref-row">
                <div>
                  <strong>Tema visual</strong>
                  <small>Sincronizado con tu cuenta</small>
                </div>
                <ThemeToggle variant="segmented" />
              </div>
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
            <Link to={ROUTES.FAVORITES} className="account-btn subtle ui-inline-btn">
              <Star size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>Ver mis favoritos</span>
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
            <h2>Verificación en dos pasos (2FA)</h2>
            <p className="info-panel-copy">
              Protege tu cuenta con códigos temporales RFC 6238 compatibles con Google Authenticator,
              1Password o Authy.
            </p>
          </div>
          <span className={`status-pill ${totpEnabled ? 'is-active' : 'is-disabled'}`}>
            {totpEnabled ? 'Activa (TOTP)' : 'Desactivada'}
          </span>
        </div>

        {totpMessage && (
          <div
            className={totpMessage.isError ? 'auth-error' : 'auth-success'}
            role={totpMessage.isError ? 'alert' : 'status'}
          >
            {totpMessage.text}
          </div>
        )}

        {recoveryCodes && recoveryCodes.length > 0 && (
          <div className="recovery-codes-panel">
            <div className="info-panel-head">
              <div>
                <strong>Tus 8 códigos de respaldo (uso único)</strong>
                <p className="info-panel-copy">
                  Guárdalos ahora: no volverán a mostrarse completos si recargas la página.
                </p>
              </div>
              <button
                type="button"
                className="account-btn subtle"
                onClick={() => void handleCopyRecoveryCodes()}
              >
                Copiar códigos
              </button>
            </div>
            <div className="recovery-codes-grid">
              {recoveryCodes.map((code) => (
                <code key={code} className="recovery-code-pill">
                  {code}
                </code>
              ))}
            </div>
          </div>
        )}

        {!authConfigured ? (
          <div className="auth-notice" role="status">
            Configura <code>VITE_AUTH_API_BASE_URL</code> para activar la verificación 2FA en{' '}
            <code>pichanguinha-auth</code>.
          </div>
        ) : !totpEnabled ? (
          totpSetup ? (
            <div className="totp-setup-box">
              <div className="totp-qr-column">
                {totpQrDataUrl && (
                  <img
                    src={totpQrDataUrl}
                    alt="Código QR para configurar autenticación 2FA"
                    className="totp-qr-img"
                    width={200}
                    height={200}
                  />
                )}
              </div>
              <div className="totp-setup-details">
                <p className="info-panel-copy">
                  Escanea el QR con tu aplicación autenticadora o ingresa esta clave manualmente:
                </p>
                <div className="totp-secret-box">
                  <code className="totp-secret-code">{totpSetup.secret}</code>
                </div>
                <form className="auth-form" onSubmit={(e) => void handleEnableTwoFactor(e)} noValidate>
                  <div className="field-group">
                    <label htmlFor="totp-enable-code">Código de 6 dígitos de tu app</label>
                    <input
                      id="totp-enable-code"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      placeholder="123456"
                      value={totpVerifyCode}
                      onChange={(e) => setTotpVerifyCode(e.target.value)}
                      required
                    />
                  </div>
                  <div className="info-panel-actions">
                    <button type="submit" className="account-btn primary" disabled={totpBusy}>
                      {totpBusy ? 'Verificando...' : 'Activar 2FA'}
                    </button>
                    <button
                      type="button"
                      className="account-btn subtle"
                      disabled={totpBusy}
                      onClick={() => {
                        setTotpSetup(null);
                        setTotpQrDataUrl(null);
                      }}
                    >
                      Cancelar
                    </button>
                  </div>
                </form>
              </div>
            </div>
          ) : (
            <div className="info-panel-actions">
              <button
                type="button"
                className="account-btn primary"
                disabled={totpBusy}
                onClick={() => void handleStartTwoFactorSetup()}
              >
                {totpBusy ? 'Generando secreto...' : 'Configurar 2FA'}
              </button>
            </div>
          )
        ) : (
          <form className="auth-form" onSubmit={(e) => void handleDisableTwoFactor(e)} noValidate>
            {remainingRecoveryCodes != null && (
              <p className="info-panel-copy">
                Códigos de respaldo disponibles: <strong>{remainingRecoveryCodes}</strong>
              </p>
            )}
            <div className="totp-actions-grid">
              <div className="field-group">
                <label htmlFor="totp-manage-password">Contraseña de tu cuenta</label>
                <input
                  id="totp-manage-password"
                  type="password"
                  autoComplete="current-password"
                  value={totpManagePassword}
                  onChange={(e) => setTotpManagePassword(e.target.value)}
                  required
                />
              </div>
              <div className="field-group">
                <label htmlFor="totp-manage-code">Código TOTP o de respaldo</label>
                <input
                  id="totp-manage-code"
                  type="text"
                  placeholder="123456 o ABCD-EFGH"
                  value={totpManageCode}
                  onChange={(e) => setTotpManageCode(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="info-panel-actions">
              <button
                type="button"
                className="account-btn subtle"
                disabled={totpBusy}
                onClick={() => void handleRegenerateRecoveryCodes()}
              >
                Regenerar códigos de respaldo
              </button>
              <button type="submit" className="account-btn danger" disabled={totpBusy}>
                {totpBusy ? 'Procesando...' : 'Desactivar 2FA'}
              </button>
            </div>
          </form>
        )}
      </section>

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
                className="account-btn subtle ui-inline-btn"
                disabled={loadingSessions}
                onClick={() => void loadSessions()}
              >
                <RefreshCw
                  size={13}
                  strokeWidth={2.2}
                  className={loadingSessions ? 'ui-spin' : undefined}
                  aria-hidden="true"
                />
                <span>{loadingSessions ? 'Actualizando...' : 'Actualizar'}</span>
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
                  <dl className="session-meta-grid">
                    <div>
                      <dt>IP</dt>
                      <dd className="session-ip">{session.ipAddress ?? '—'}</dd>
                    </div>
                    <div>
                      <dt>Iniciada</dt>
                      <dd>{formatDateTime(session.createdAt, timeFormat)}</dd>
                    </div>
                    <div>
                      <dt>Expira</dt>
                      <dd>{formatDateTime(session.expiresAt, timeFormat)}</dd>
                    </div>
                  </dl>
                </div>

                <button
                  type="button"
                  className="account-btn subtle session-revoke-btn"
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
