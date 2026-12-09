import { usePreferences } from '../../context/PreferencesContext';

interface TimeFormatToggleProps {
  compact?: boolean;
}

export function TimeFormatToggle({ compact = false }: TimeFormatToggleProps) {
  const { timeFormat, setTimeFormat } = usePreferences();

  return (
    <div
      className={`theme-segmented ${compact ? 'is-compact' : ''}`}
      role="group"
      aria-label="Seleccionar formato horario"
    >
      <button
        type="button"
        className={`theme-seg-btn ${timeFormat === '24h' ? 'is-active' : ''}`}
        aria-pressed={timeFormat === '24h'}
        onClick={() => setTimeFormat('24h')}
      >
        <span>24h</span>
      </button>
      <button
        type="button"
        className={`theme-seg-btn ${timeFormat === '12h' ? 'is-active' : ''}`}
        aria-pressed={timeFormat === '12h'}
        onClick={() => setTimeFormat('12h')}
      >
        <span>12h</span>
      </button>
    </div>
  );
}
