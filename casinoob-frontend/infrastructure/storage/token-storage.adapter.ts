import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'casinoob_access_token';
const REFRESH_TOKEN_KEY = 'casinoob_refresh_token';

export interface StoredTokens {
  accessToken: string | null;
  refreshToken: string | null;
}

const isWeb = Platform.OS === 'web';

const hasLocalStorage = (): boolean =>
  typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';

const getItem = async (key: string): Promise<string | null> => {
  if (isWeb) {
    if (!hasLocalStorage()) return null;
    return window.localStorage.getItem(key);
  }

  return SecureStore.getItemAsync(key);
};

const setItem = async (key: string, value: string): Promise<void> => {
  if (isWeb) {
    if (!hasLocalStorage()) return;
    window.localStorage.setItem(key, value);
    return;
  }

  await SecureStore.setItemAsync(key, value);
};

const deleteItem = async (key: string): Promise<void> => {
  if (isWeb) {
    if (!hasLocalStorage()) return;
    window.localStorage.removeItem(key);
    return;
  }

  await SecureStore.deleteItemAsync(key);
};

export const tokenStorageAdapter = {
  getAccessToken: (): Promise<string | null> => getItem(ACCESS_TOKEN_KEY),

  setAccessToken: (token: string): Promise<void> => setItem(ACCESS_TOKEN_KEY, token),

  getRefreshToken: (): Promise<string | null> => getItem(REFRESH_TOKEN_KEY),

  setRefreshToken: (token: string): Promise<void> => setItem(REFRESH_TOKEN_KEY, token),

  getTokens: async (): Promise<StoredTokens> => {
    const [accessToken, refreshToken] = await Promise.all([
      getItem(ACCESS_TOKEN_KEY),
      getItem(REFRESH_TOKEN_KEY),
    ]);

    return { accessToken, refreshToken };
  },

  saveTokens: async (accessToken: string, refreshToken: string): Promise<void> => {
    await Promise.all([
      setItem(ACCESS_TOKEN_KEY, accessToken),
      setItem(REFRESH_TOKEN_KEY, refreshToken),
    ]);
  },

  clearTokens: async (): Promise<void> => {
    await Promise.all([
      deleteItem(ACCESS_TOKEN_KEY),
      deleteItem(REFRESH_TOKEN_KEY),
    ]);
  },
};
