import { Zap } from 'lucide-react';
import { type FormEvent, useState } from 'react';
import { useOptionalAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type { StreamState } from '../hooks/useLiveStream';
import { footballApi } from '../services/api';
import type { HealthStatus } from '../types/football';
import { formatTimeOnly } from '../utils/matchSchedule';
import { AccountNav } from './layout/AccountNav';
import { ThemeToggle } from './layout/ThemeToggle';

interface LiveTickerBarProps {
  streamState: StreamState;
  lastEventAt: string | null;
  health: HealthStatus | null;
}

export function LiveTickerBar({ streamState, lastEventAt, health }: LiveTickerBarProps) {
  const auth = useOptionalAuth();
  const isAdminSession = Boolean(auth?.isAuthenticated && auth?.isAdmin);
  const { timeFormat } = usePreferences();
  const [devOpen, setDevOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [tickFeedback, setTickFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSimulateGoal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!isAdminSession && !apiKey.trim()) {
      setTickFeedback({
        message: 'Inicia sesión como ADMIN o ingresa la X-API-Key de administración.',
        isError: true,
      });
      return;
    }
    setBusy(true);
    setTickFeedback(null);
    try {
      const res = isAdminSession
        ? await footballApi.triggerSimulatorTickWithAuth(true)
        : await footballApi.triggerSimulatorTick(apiKey.trim(), true);
      setTickFeedback({
        message: `Guardado en DB y enviado por SSE (${res.matchesChanged} partidos actualizados)`,
        isError: false,
      });
    } catch (err) {
      setTickFeedback({
        message: err instanceof Error ? err.message : 'Error al disparar simulación',
        isError: true,
      });
    } finally {
      setBusy(false);
    }
  };

  const stateText =
    streamState === 'connected'
      ? 'SSE En Tiempo Real'
      : streamState === 'connecting'
      ? 'Conectando...'
      : streamState === 'fallback'
      ? 'Polling respaldo'
      : 'Reconectando...';

  return (
    <header className={`topbar ${health?.simulatedMode ? 'has-sim' : ''}`}>
      <div className="topbar-left">
        <span className={`conn-badge desktop-conn-badge ${streamState}`}>
          <span className="conn-dot" />
          {stateText}
        </span>

        {health && (
          <span className="provider-chip">
            Fuente: <strong>{health.provider}</strong>
          </span>
        )}

        {lastEventAt && (
          <span className="last-update">
            Último push: {formatTimeOnly(new Date(lastEventAt), timeFormat)}
          </span>
        )}
      </div>

      <div className="topbar-right">
        {health?.simulatedMode && (
          <div className="sim-control-wrap">
            <button
              type="button"
              className="dev-toggle-btn"
              aria-expanded={devOpen}
              onClick={() => setDevOpen((prev) => !prev)}
            >
              {devOpen ? (
                'Cerrar panel sim'
              ) : (
                <span className="ui-inline-btn">
                  <Zap size={13} strokeWidth={2.2} aria-hidden="true" />
                  <span>Simular Gol Live</span>
                </span>
              )}
            </button>

            {devOpen && (
              <form className="dev-popover" onSubmit={handleSimulateGoal}>
                <p className="dev-hint">
                  {isAdminSession
                    ? 'Sesión ADMIN detectada: puedes disparar un gol al instante sin ingresar API key.'
                    : 'Dispara un gol en el backend protegido (POST /api/v1/admin/simulator/tick) usando tu cuenta ADMIN o X-API-Key.'}
                </p>
                {!isAdminSession && (
                  <input
                    type="password"
                    placeholder="X-API-Key de administración"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    className="dev-input"
                  />
                )}
                <button type="submit" className="dev-action-btn" disabled={busy}>
                  {busy ? 'Actualizando...' : 'Anotar gol y actualizar en vivo'}
                </button>
                {tickFeedback && (
                  <small className={`dev-feedback ${tickFeedback.isError ? 'is-error' : ''}`}>
                    {tickFeedback.message}
                  </small>
                )}
              </form>
            )}
          </div>
        )}

        <ThemeToggle />

        <AccountNav />
      </div>
    </header>
  );
}
