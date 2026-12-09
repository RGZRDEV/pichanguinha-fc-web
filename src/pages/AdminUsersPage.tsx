import { ArrowLeft, ArrowRight } from 'lucide-react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppPageLayout } from '../components/layout/AppPageLayout';
import { useAuth } from '../context/AuthContext';
import { usePreferences } from '../context/PreferencesContext';
import { ROUTES } from '../routes/paths';
import { authApi } from '../services/authApi';
import type { AdminUserRow, PageResponse, TimeFormat, UserRole } from '../types/auth';

function formatShortDate(iso: string | null, timeFormat: TimeFormat = '24h'): string {
  if (!iso) return 'Nunca';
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

export function AdminUsersPage() {
  const { user, authConfigured } = useAuth();
  const { timeFormat } = usePreferences();

  const [searchInput, setSearchInput] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [page, setPage] = useState(0);
  const [data, setData] = useState<PageResponse<AdminUserRow> | null>(null);
  const [loading, setLoading] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    if (!authConfigured) {
      setData(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const response = await authApi.listAdminUsers({
        page,
        size: 10,
        q: appliedQuery,
      });
      setData(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cargar el listado de usuarios.');
    } finally {
      setLoading(false);
    }
  }, [authConfigured, page, appliedQuery]);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleSearchSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setPage(0);
    setAppliedQuery(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setPage(0);
    setAppliedQuery('');
  };

  const handleToggleRole = async (row: AdminUserRow) => {
    const nextRole: UserRole = row.role === 'ADMIN' ? 'USER' : 'ADMIN';
    setBusyUserId(row.id);
    setError(null);
    try {
      const updated = await authApi.updateAdminUserRole(row.id, nextRole);
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) => (item.id === updated.id ? updated : item)),
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el rol.');
    } finally {
      setBusyUserId(null);
    }
  };

  const handleToggleStatus = async (row: AdminUserRow) => {
    setBusyUserId(row.id);
    setError(null);
    try {
      const updated = await authApi.updateAdminUserStatus(row.id, !row.enabled);
      setData((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((item) => (item.id === updated.id ? updated : item)),
            }
          : prev
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo actualizar el estado.');
    } finally {
      setBusyUserId(null);
    }
  };

  return (
    <AppPageLayout
      title="Administración de usuarios"
      subtitle={`Sesión administrativa activa (${user?.email ?? user?.username ?? 'ADMIN'}).`}
    >
      <section className="info-panel">
        <div className="info-panel-head">
          <h2>Gestión de cuentas y roles</h2>
          <Link to={ROUTES.PROFILE} className="account-btn subtle">
            Volver a mi perfil
          </Link>
        </div>

        {!authConfigured && (
          <div className="auth-notice" role="status">
            Configura <code>VITE_AUTH_API_BASE_URL</code> para administrar usuarios en vivo desde{' '}
            <code>pichanguinha-auth</code>.
          </div>
        )}

        <form className="admin-toolbar" onSubmit={handleSearchSubmit}>
          <input
            type="search"
            aria-label="Buscar usuarios"
            placeholder="Buscar por correo, usuario o nombre..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
          <button type="submit" className="account-btn primary" disabled={loading}>
            Buscar
          </button>
          {appliedQuery && (
            <button type="button" className="account-btn subtle" onClick={handleClearSearch}>
              Limpiar
            </button>
          )}
        </form>

        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        {loading && !data ? (
          <p className="info-panel-copy">Cargando usuarios...</p>
        ) : data && data.items.length === 0 ? (
          <p className="info-panel-copy">No se encontraron cuentas con ese criterio.</p>
        ) : data ? (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Estado</th>
                    <th>Último acceso</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row) => {
                    const isSelf = row.id === user?.id;
                    const isBusy = busyUserId === row.id;
                    return (
                      <tr key={row.id}>
                        <td className="admin-td-user" data-label="Usuario">
                          <div className="admin-user-cell">
                            <strong>{row.displayName}</strong>
                            <small>
                              @{row.username} · {row.email}
                            </small>
                          </div>
                        </td>
                        <td className="admin-td-role" data-label="Rol">
                          <span className={`role-pill ${row.role === 'ADMIN' ? 'is-admin' : ''}`}>
                            {row.role}
                          </span>
                        </td>
                        <td className="admin-td-status" data-label="Estado">
                          <span
                            className={`status-pill ${row.enabled ? 'is-active' : 'is-disabled'}`}
                          >
                            {row.enabled ? 'Activo' : 'Suspendido'}
                          </span>
                        </td>
                        <td className="admin-td-date admin-date-cell" data-label="Último acceso">
                          {formatShortDate(row.lastLoginAt, timeFormat)}
                        </td>
                        <td className="admin-td-actions" data-label="Acciones">
                          <div className="admin-actions-cell">
                            <button
                              type="button"
                              className="account-btn subtle"
                              disabled={isBusy}
                              onClick={() => void handleToggleRole(row)}
                            >
                              {row.role === 'ADMIN' ? 'Pasar a USER' : 'Hacer ADMIN'}
                            </button>
                            <button
                              type="button"
                              className={`account-btn ${row.enabled ? 'danger' : 'primary'}`}
                              disabled={isBusy || (isSelf && row.enabled)}
                              title={
                                isSelf && row.enabled
                                  ? 'No puedes desactivar tu propia cuenta'
                                  : undefined
                              }
                              onClick={() => void handleToggleStatus(row)}
                            >
                              {row.enabled ? 'Desactivar' : 'Activar'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="pagination-bar">
              <button
                type="button"
                className="account-btn subtle ui-inline-btn"
                disabled={loading || page <= 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
              >
                <ArrowLeft size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Anterior</span>
              </button>
              <span className="pagination-meta">
                Página {data.page + 1} de {Math.max(1, data.totalPages)} · {data.totalItems}{' '}
                {data.totalItems === 1 ? 'usuario' : 'usuarios'}
              </span>
              <button
                type="button"
                className="account-btn subtle ui-inline-btn"
                disabled={loading || page + 1 >= data.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                <span>Siguiente</span>
                <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          </>
        ) : null}
      </section>
    </AppPageLayout>
  );
}

export default AdminUsersPage;
