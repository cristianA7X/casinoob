import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { tokenStorageAdapter } from '../storage/token-storage.adapter';

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

interface RefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}

const rawApiUrl = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:5000';

export const API_BASE_URL = rawApiUrl
  .trim()
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '');

const PUBLIC_AUTH_PATHS = [
  '/api/auth/login',
  '/api/auth/register',
  '/api/auth/refresh',
];

const NO_REFRESH_PATHS = [
  ...PUBLIC_AUTH_PATHS,
  '/api/auth/logout',
];

type SessionExpiredListener = () => void;

let onSessionExpired: SessionExpiredListener | null = null;
let activeRefreshPromise: Promise<string | null> | null = null;

export const setOnSessionExpired = (
  listener: SessionExpiredListener | null
): void => {
  onSessionExpired = listener;
};

const matchesPath = (url: string | undefined, paths: string[]): boolean => {
  if (!url) return false;
  return paths.some((path) => url.includes(path));
};

const setAuthorizationHeader = (
  config: InternalAxiosRequestConfig,
  token: string
): void => {
  if (typeof config.headers.set === 'function') {
    config.headers.set('Authorization', `Bearer ${token}`);
  } else {
    config.headers.Authorization = `Bearer ${token}`;
  }
};

const handleSessionExpired = async (): Promise<void> => {
  await tokenStorageAdapter.clearTokens();
  onSessionExpired?.();
};

const executeRefresh = async (): Promise<string | null> => {
  const currentRefreshToken = await tokenStorageAdapter.getRefreshToken();
  if (!currentRefreshToken) {
    await handleSessionExpired();
    return null;
  }

  try {
    const { data } = await axios.post<RefreshTokenResponse>(
      `${API_BASE_URL}/api/auth/refresh`,
      { refreshToken: currentRefreshToken },
      {
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        timeout: 15000,
      }
    );

    if (!data?.accessToken || !data?.refreshToken) {
      await handleSessionExpired();
      return null;
    }

    await tokenStorageAdapter.saveTokens(data.accessToken, data.refreshToken);
    return data.accessToken;
  } catch {
    await handleSessionExpired();
    return null;
  }
};

const refreshAccessToken = (): Promise<string | null> => {
  if (!activeRefreshPromise) {
    activeRefreshPromise = executeRefresh().finally(() => {
      activeRefreshPromise = null;
    });
  }

  return activeRefreshPromise;
};

export const casinoobApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

casinoobApi.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    if (!matchesPath(config.url, PUBLIC_AUTH_PATHS)) {
      const accessToken = await tokenStorageAdapter.getAccessToken();
      if (accessToken) {
        setAuthorizationHeader(config, accessToken);
      }
    }

    return config;
  },
  (error) => Promise.reject(error)
);

casinoobApi.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      matchesPath(originalRequest.url, NO_REFRESH_PATHS)
    ) {
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    const newAccessToken = await refreshAccessToken();
    if (!newAccessToken) {
      return Promise.reject(error);
    }

    setAuthorizationHeader(originalRequest, newAccessToken);
    return casinoobApi(originalRequest);
  }
);
