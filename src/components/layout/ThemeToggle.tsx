import { useTheme } from '../../context/ThemeContext';

interface ThemeToggleProps {
  variant?: 'icon' | 'segmented';
}

export function ThemeToggle({ variant = 'icon' }: ThemeToggleProps) {
  const { theme, isLight, setTheme, toggleTheme } = useTheme();

  if (variant === 'segmented') {
    return (
      <div className="theme-segmented" role="group" aria-label="Seleccionar tema visual">
        <button
          type="button"
          className={`theme-seg-btn ${theme === 'dark' ? 'is-active' : ''}`}
          aria-pressed={theme === 'dark'}
          onClick={() => setTheme('dark')}
        >
          <span aria-hidden="true">🌙</span>
          <span>Nocturno</span>
        </button>
        <button
          type="button"
          className={`theme-seg-btn ${theme === 'light' ? 'is-active' : ''}`}
          aria-pressed={theme === 'light'}
          onClick={() => setTheme('light')}
        >
          <span aria-hidden="true">☀️</span>
          <span>Día</span>
        </button>
      </div>
    );
  }

  return (
    <button
      type="button"
      className="theme-toggle-btn"
      aria-label={isLight ? 'Cambiar a modo nocturno' : 'Cambiar a modo día'}
      title={isLight ? 'Cambiar a modo nocturno' : 'Cambiar a modo día'}
      onClick={toggleTheme}
    >
      <span aria-hidden="true">{isLight ? '🌙' : '☀️'}</span>
    </button>
  );
}
