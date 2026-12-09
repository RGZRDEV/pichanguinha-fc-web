import { type FormEvent, useState } from 'react';
import { Link } from 'react-router-dom';
import type { StreamState } from '../hooks/useLiveStream';
import { ROUTES } from '../routes/paths';
import { footballApi } from '../services/api';
import type { HealthStatus } from '../types/football';
import { AccountNav } from './layout/AccountNav';

interface LiveTickerBarProps {
  streamState: StreamState;
  lastEventAt: string | null;
  health: HealthStatus | null;
}

export function LiveTickerBar({ streamState, lastEventAt, health }: LiveTickerBarProps) {
  const [devOpen, setDevOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [tickFeedback, setTickFeedback] = useState<{
    message: string;
    isError: boolean;
  } | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSimulateGoal = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      setTickFeedback({
        message: 'Ingresa tu X-API-Key de administración.',
        isError: true,
      });
      return;
    }
    setBusy(true);
    setTickFeedback(null);
    try {
      const res = await footballApi.triggerSimulatorTick(apiKey.trim(), true);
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
            Último push: {new Date(lastEventAt).toLocaleTimeString('es-CL')}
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
              {devOpen ? 'Cerrar panel sim' : '⚡ Simular Gol Live'}
            </button>

            {devOpen && (
              <form className="dev-popover" onSubmit={handleSimulateGoal}>
                <p className="dev-hint">
                  Dispara un gol en el backend protegido (<code>POST /api/v1/admin/simulator/tick</code>)
                  para verificar guardado en PostgreSQL + push SSE inmediato.
                </p>
                <input
                  type="password"
                  placeholder="X-API-Key de administración"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="dev-input"
                />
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

        <Link to={ROUTES.CHANGELOG} className="topbar-changelog-link">
          Novedades
        </Link>

        <AccountNav />
      </div>
    </header>
  );
}
