import { useState } from 'react';
import type { StreamState } from '../hooks/useLiveStream';
import { footballApi } from '../services/api';
import type { HealthStatus } from '../types/football';

interface LiveTickerBarProps {
  streamState: StreamState;
  lastEventAt: string | null;
  health: HealthStatus | null;
}

export function LiveTickerBar({ streamState, lastEventAt, health }: LiveTickerBarProps) {
  const [devOpen, setDevOpen] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [tickStatus, setTickStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleSimulateGoal = async () => {
    if (!apiKey.trim()) {
      setTickStatus('Ingresa tu X-API-Key de administración.');
      return;
    }
    setBusy(true);
    setTickStatus(null);
    try {
      const res = await footballApi.triggerSimulatorTick(apiKey.trim(), true);
      setTickStatus(`Guardado en DB y enviado por SSE (${res.matchesChanged} partidos actualizados)`);
    } catch (err) {
      setTickStatus(err instanceof Error ? err.message : 'Error al disparar simulación');
    } finally {
      setBusy(false);
    }
  };

  const stateText =
    streamState === 'connected'
      ? 'SSE En Tiempo Real'
      : streamState === 'connecting'
      ? 'Conectando...'
      : 'Reconectando...';

  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className={`conn-badge ${streamState}`}>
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

      {health?.simulatedMode && (
        <div className="topbar-right">
          <button
            type="button"
            className="dev-toggle-btn"
            onClick={() => setDevOpen((prev) => !prev)}
          >
            {devOpen ? 'Cerrar panel sim' : '⚡ Simular Gol Live'}
          </button>

          {devOpen && (
            <div className="dev-popover">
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
              <button
                type="button"
                className="dev-action-btn"
                onClick={handleSimulateGoal}
                disabled={busy}
              >
                {busy ? 'Actualizando...' : 'Anotar gol y actualizar en vivo'}
              </button>
              {tickStatus && <small className="dev-feedback">{tickStatus}</small>}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
