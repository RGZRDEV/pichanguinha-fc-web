import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QRCode from 'qrcode';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../context/AuthContext';
import { authApi } from '../services/authApi';
import type { UserProfile } from '../types/auth';
import { ForgotPasswordPage } from './ForgotPasswordPage';
import { LoginPage } from './LoginPage';
import { ProfilePage } from './ProfilePage';
import { ResetPasswordPage } from './ResetPasswordPage';

const baseUser: UserProfile = {
  id: 'uuid-user-2fa',
  email: 'totp@pichanguinha.cl',
  username: 'totp_fc',
  displayName: 'Hincha Seguro',
  role: 'USER',
  preferredCompetitionCode: 'PL',
  bio: null,
  totpEnabled: false,
  createdAt: '2026-12-06T00:00:00Z',
  lastLoginAt: null,
};

const sampleCodes = [
  'ABCD-EF23',
  'GHJK-LM45',
  'NPQR-ST67',
  'UVWX-YZ89',
  '2345-ABCD',
  '6789-EFGH',
  'JKLM-2345',
  'NPQR-6789',
];

describe('TwoFactor and Password Recovery UI flows', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_AUTH_API_BASE_URL', 'http://localhost:8082/api');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it('configures, enables with 8 recovery codes, and disables TOTP 2FA on ProfilePage', async () => {
    vi.spyOn(authApi, 'listSessions').mockResolvedValue([]);
    vi.spyOn(authApi, 'getTwoFactorStatus').mockResolvedValue({
      totpEnabled: false,
      remainingRecoveryCodes: 0,
    });
    vi.spyOn(authApi, 'setupTwoFactor').mockResolvedValue({
      secret: 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP',
      otpauthUri: 'otpauth://totp/Pichanguinha%20FC:totp%40pichanguinha.cl?secret=JBSWY3DPEHPK3PXP',
      issuer: 'Pichanguinha FC',
      accountName: 'totp@pichanguinha.cl',
    });
    vi.spyOn(QRCode, 'toDataURL').mockImplementation(
      (() => Promise.resolve('data:image/png;base64,fakeqrdata')) as never
    );
    const enableSpy = vi.spyOn(authApi, 'enableTwoFactor').mockResolvedValue({
      totpEnabled: true,
      recoveryCodes: sampleCodes,
    });
    const disableSpy = vi.spyOn(authApi, 'disableTwoFactor').mockResolvedValue();

    render(
      <MemoryRouter>
        <AuthProvider
          initialState={{ status: 'authenticated', user: baseUser, accessToken: 'jwt-1' }}
        >
          <ProfilePage />
        </AuthProvider>
      </MemoryRouter>
    );

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Configurar 2FA' }));

    expect(await screen.findByAltText('Código QR para configurar autenticación 2FA')).toHaveAttribute(
      'src',
      'data:image/png;base64,fakeqrdata'
    );
    expect(screen.getByText('JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Código de 6 dígitos de tu app'), '654321');
    await user.click(screen.getByRole('button', { name: 'Activar 2FA' }));

    await waitFor(() => {
      expect(enableSpy).toHaveBeenCalledWith('654321');
    });
    expect(await screen.findByText('ABCD-EF23')).toBeInTheDocument();
    expect(screen.getByText('NPQR-6789')).toBeInTheDocument();
    expect(screen.getByText(/Códigos de respaldo disponibles:/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText('Contraseña de tu cuenta'), 'MyStrongPass1!');
    await user.type(screen.getByLabelText('Código TOTP o de respaldo'), 'ABCD-EF23');
    await user.click(screen.getByRole('button', { name: 'Desactivar 2FA' }));

    await waitFor(() => {
      expect(disableSpy).toHaveBeenCalledWith({
        currentPassword: 'MyStrongPass1!',
        code: 'ABCD-EF23',
      });
    });
    expect(await screen.findByText('Verificación en dos pasos desactivada.')).toBeInTheDocument();
  });

  it('completes 2FA login challenge and password reset pages', async () => {
    vi.spyOn(authApi, 'login').mockResolvedValue({
      requiresTwoFactor: true,
      challengeToken: 'challenge-jwt-xyz',
    });
    const verifySpy = vi.spyOn(authApi, 'verifyTwoFactor').mockResolvedValue({
      accessToken: 'real-jwt-after-2fa',
      user: { ...baseUser, totpEnabled: true },
      requiresTwoFactor: false,
    });
    const forgotSpy = vi.spyOn(authApi, 'forgotPassword').mockResolvedValue({ message: 'OK' });
    const resetSpy = vi.spyOn(authApi, 'resetPassword').mockResolvedValue({ message: 'OK' });

    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={['/login']}>
        <AuthProvider initialState={{ status: 'anonymous', user: null }}>
          <Routes>
            <Route path="/" element={<div>Dashboard Principal</div>} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    await user.type(screen.getByLabelText('Correo electrónico o usuario'), 'totp@pichanguinha.cl');
    await user.type(screen.getByLabelText('Contraseña'), 'MyStrongPass1!');
    await user.click(screen.getByRole('button', { name: 'Iniciar sesión' }));

    expect(await screen.findByText('Verificación en dos pasos')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Código de verificación'), '112233');
    await user.click(screen.getByRole('button', { name: 'Confirmar e ingresar' }));

    await waitFor(() => {
      expect(verifySpy).toHaveBeenCalledWith({
        challengeToken: 'challenge-jwt-xyz',
        code: '112233',
      });
    });
    expect(await screen.findByText('Dashboard Principal')).toBeInTheDocument();

    // Forgot + Reset routes
    render(
      <MemoryRouter initialEntries={['/forgot-password']}>
        <AuthProvider initialState={{ status: 'anonymous', user: null }}>
          <ForgotPasswordPage />
        </AuthProvider>
      </MemoryRouter>
    );
    await user.type(screen.getByLabelText('Correo electrónico'), 'totp@pichanguinha.cl');
    await user.click(screen.getByRole('button', { name: 'Enviar enlace de recuperación' }));
    await waitFor(() => {
      expect(forgotSpy).toHaveBeenCalledWith('totp@pichanguinha.cl');
    });

    render(
      <MemoryRouter initialEntries={['/reset-password?token=reset-token-999']}>
        <AuthProvider initialState={{ status: 'anonymous', user: null }}>
          <ResetPasswordPage />
        </AuthProvider>
      </MemoryRouter>
    );
    await user.type(screen.getByLabelText('Nueva contraseña'), 'NewStrongPassword2!');
    await user.type(screen.getByLabelText('Confirmar nueva contraseña'), 'NewStrongPassword2!');
    await user.click(screen.getByRole('button', { name: 'Actualizar contraseña' }));
    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith('reset-token-999', 'NewStrongPassword2!');
    });
  });
});
