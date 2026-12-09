import { ToastViewport } from './components/layout/ToastViewport';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AppRoutes } from './routes/AppRoutes';
import './App.css';

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <AppRoutes />
          <ToastViewport />
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
