import { useEffect, useState } from 'react';

/**
 * Mantiene un timestamp sincronizado que avanza cada `intervalMs` solo mientras `enabled`
 * sea verdadero (por ejemplo, cuando hay partidos programados visibles) y se refresca al
 * volver el foco de la pestaña para mantener exactas las etiquetas relativas ("En X min",
 * "Próximo a iniciar", "Hoy · HH:mm").
 */
export function useNowTick(enabled: boolean, intervalMs = 30_000): number {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!enabled) return;

    setNowMs(Date.now());

    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, intervalMs);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setNowMs(Date.now());
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [enabled, intervalMs]);

  return nowMs;
}
