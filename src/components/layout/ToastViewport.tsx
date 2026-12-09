import { AlertCircle, CheckCircle2, CircleDot, Star, X } from 'lucide-react';
import { type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useToast, type ToastVariant } from '../../context/ToastContext';

function fallbackIcon(variant: ToastVariant): ReactNode {
  switch (variant) {
    case 'goal':
      return <CircleDot size={17} strokeWidth={2.2} aria-hidden="true" />;
    case 'error':
      return <AlertCircle size={17} strokeWidth={2.2} aria-hidden="true" />;
    case 'success':
      return <CheckCircle2 size={17} strokeWidth={2.2} aria-hidden="true" />;
    case 'info':
    default:
      return <Star size={17} strokeWidth={2.2} aria-hidden="true" />;
  }
}

export function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <div className="toast-viewport" role="region" aria-label="Notificaciones">
      {toasts.map((toast) => {
        const isAlert = toast.variant === 'error';
        const progressStyle = {
          '--toast-duration': `${toast.durationMs}ms`,
        } as CSSProperties;

        return (
          <div
            key={toast.id}
            className={`toast-card is-${toast.variant}`}
            role={isAlert ? 'alert' : 'status'}
            aria-live={isAlert ? 'assertive' : 'polite'}
          >
            <div className="toast-visual" aria-hidden="true">
              {toast.crestUrl ? (
                <img src={toast.crestUrl} alt="" className="toast-crest" />
              ) : (
                <span className="toast-icon-fallback">{fallbackIcon(toast.variant)}</span>
              )}
            </div>

            <div className="toast-body">
              {toast.badge && <span className="toast-badge">{toast.badge}</span>}
              <strong className="toast-title">{toast.title}</strong>
              {toast.subtitle && <p className="toast-subtitle">{toast.subtitle}</p>}
              {toast.actionLabel && toast.actionTo && (
                <Link
                  to={toast.actionTo}
                  className="toast-action-link"
                  onClick={() => dismissToast(toast.id)}
                >
                  {toast.actionLabel}
                </Link>
              )}
            </div>

            <button
              type="button"
              className="toast-close-btn"
              aria-label="Cerrar notificación"
              onClick={() => dismissToast(toast.id)}
            >
              <X size={14} strokeWidth={2.2} aria-hidden="true" />
            </button>

            {toast.durationMs > 0 && <span className="toast-progress" style={progressStyle} />}
          </div>
        );
      })}
    </div>
  );
}
