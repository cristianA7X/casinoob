import { casinoobApi } from '../../infrastructure/api/casinoob.api';
import type {
  AuthResponse,
  LoginRequest,
  RefreshTokenRequest,
  RegisterRequest,
} from '../../infrastructure/interfaces';
import { tokenStorageAdapter } from '../../infrastructure/storage/token-storage.adapter';

export const registerAction = async (
  payload: RegisterRequest
): Promise<AuthResponse> => {
  const { data } = await casinoobApi.post<AuthResponse>('/api/auth/register', {
    email: payload.email.trim(),
    nombreUsuario: payload.nombreUsuario.trim(),
    password: payload.password,
  });

  await tokenStorageAdapter.saveTokens(data.accessToken, data.refreshToken);
  return data;
};

export const loginAction = async (
  payload: LoginRequest
): Promise<AuthResponse> => {
  const { data } = await casinoobApi.post<AuthResponse>('/api/auth/login', {
    email: payload.email.trim(),
    password: payload.password,
  });

  await tokenStorageAdapter.saveTokens(data.accessToken, data.refreshToken);
  return data;
};

export const refreshTokenAction = async (
  refreshToken?: string
): Promise<AuthResponse> => {
  const token = refreshToken ?? (await tokenStorageAdapter.getRefreshToken());

  if (!token) {
    throw new Error('No hay refresh token almacenado para renovar la sesión.');
  }

  const body: RefreshTokenRequest = { refreshToken: token };
  const { data } = await casinoobApi.post<AuthResponse>('/api/auth/refresh', body);

  await tokenStorageAdapter.saveTokens(data.accessToken, data.refreshToken);
  return data;
};

export const logoutAction = async (refreshToken?: string): Promise<void> => {
  const token = refreshToken ?? (await tokenStorageAdapter.getRefreshToken());

  try {
    if (token) {
      const body: RefreshTokenRequest = { refreshToken: token };
      await casinoobApi.post('/api/auth/logout', body);
    }
  } finally {
    await tokenStorageAdapter.clearTokens();
  }
};
