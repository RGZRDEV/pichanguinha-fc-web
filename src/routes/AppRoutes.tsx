import { Suspense, lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import { GuestOnly, RequireAdmin, RequireAuth } from '../components/auth/RouteGuards';
import { DashboardPage } from '../pages/DashboardPage';
import { ROUTES } from './paths';

const LoginPage = lazy(() => import('../pages/LoginPage'));
const RegisterPage = lazy(() => import('../pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/ResetPasswordPage'));
const FavoritesPage = lazy(() => import('../pages/FavoritesPage'));
const ProfilePage = lazy(() => import('../pages/ProfilePage'));
const AdminUsersPage = lazy(() => import('../pages/AdminUsersPage'));
const ChangelogPage = lazy(() => import('../pages/ChangelogPage'));
const MatchDetailPage = lazy(() => import('../pages/MatchDetailPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function RouteSuspenseFallback() {
  return (
    <div className="route-loading-shell" role="status" aria-live="polite">
      <div className="route-loading-card">
        <span className="brand-dot" />
        <span>Cargando vista...</span>
      </div>
    </div>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteSuspenseFallback />}>
      <Routes>
        {/* Tablero principal en tiempo real (público) */}
        <Route path={ROUTES.HOME} element={<DashboardPage />} />
        <Route path={ROUTES.LIVE} element={<DashboardPage initialSection="LIVE" />} />
        <Route path={ROUTES.LEAGUE_PATTERN} element={<DashboardPage />} />
        <Route path={ROUTES.MATCH_PATTERN} element={<MatchDetailPage />} />
        <Route path={ROUTES.MATCH_SLUG_PATTERN} element={<MatchDetailPage />} />
        <Route path={ROUTES.CHANGELOG} element={<ChangelogPage />} />

        {/* Rutas de cuenta solo para visitantes no autenticados */}
        <Route element={<GuestOnly />}>
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
          <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
        </Route>

        {/* Rutas protegidas para cualquier usuario autenticado */}
        <Route element={<RequireAuth />}>
          <Route path={ROUTES.FAVORITES} element={<FavoritesPage />} />
          <Route path={ROUTES.PROFILE} element={<ProfilePage />} />
        </Route>

        {/* Rutas exclusivas para administradores */}
        <Route element={<RequireAdmin />}>
          <Route path={ROUTES.ADMIN_USERS} element={<AdminUsersPage />} />
        </Route>

        {/* Fallback 404 */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
