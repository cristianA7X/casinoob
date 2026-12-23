import { isAxiosError } from 'axios';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  loginAction,
  logoutAction,
  refreshTokenAction,
  registerAction,
} from '../../core/actions/auth.actions';
import { obtenerPerfilAction } from '../../core/actions/usuario.actions';
import { setOnSessionExpired } from '../../infrastructure/api/casinoob.api';
import type {
  AuthResponse,
  LoginRequest,
  PerfilUsuario,
  RegisterRequest,
  UsuarioAuth,
} from '../../infrastructure/interfaces';
import { tokenStorageAdapter } from '../../infrastructure/storage/token-storage.adapter';

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated';

export interface AuthContextValue {
  status: AuthStatus;
  user: UsuarioAuth | null;
  isAdmin: boolean;
  login: (payload: LoginRequest) => Promise<AuthResponse>;
  register: (payload: RegisterRequest) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  checkAuthStatus: () => Promise<void>;
  updateUser: (partial: Partial<UsuarioAuth>) => void;
}

const mapPerfilToUsuarioAuth = (perfil: PerfilUsuario): UsuarioAuth => ({
  id: perfil.id,
  email: perfil.email,
  nombreUsuario: perfil.nombreUsuario,
  rol: perfil.rol,
  saldo: perfil.saldo,
  ultimoBonoUtc: perfil.ultimoBonoUtc,
});

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [user, setUser] = useState<UsuarioAuth | null>(null);

  const checkAuthStatus = useCallback(async () => {
    setStatus('checking');

    try {
      const { accessToken, refreshToken } =
        await tokenStorageAdapter.getTokens();

      if (!accessToken && !refreshToken) {
        setUser(null);
        setStatus('unauthenticated');
        return;
      }

      if (!accessToken && refreshToken) {
        const authData = await refreshTokenAction(refreshToken);
        setUser(authData.usuario);
        setStatus('authenticated');
        return;
      }

      const perfil = await obtenerPerfilAction();
      setUser(mapPerfilToUsuarioAuth(perfil));
      setStatus('authenticated');
    } catch (error) {
      if (
        isAxiosError(error) &&
        (error.response?.status === 401 || error.response?.status === 403)
      ) {
        await tokenStorageAdapter.clearTokens();
      }

      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  useEffect(() => {
    setOnSessionExpired(() => {
      setUser(null);
      setStatus('unauthenticated');
    });

    void checkAuthStatus();

    return () => {
      setOnSessionExpired(null);
    };
  }, [checkAuthStatus]);

  const login = useCallback(
    async (payload: LoginRequest): Promise<AuthResponse> => {
      const data = await loginAction(payload);
      setUser(data.usuario);
      setStatus('authenticated');
      return data;
    },
    []
  );

  const register = useCallback(
    async (payload: RegisterRequest): Promise<AuthResponse> => {
      const data = await registerAction(payload);
      setUser(data.usuario);
      setStatus('authenticated');
      return data;
    },
    []
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutAction();
    } finally {
      setUser(null);
      setStatus('unauthenticated');
    }
  }, []);

  const updateUser = useCallback((partial: Partial<UsuarioAuth>) => {
    setUser((prev) => (prev ? { ...prev, ...partial } : prev));
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      isAdmin: user?.rol === 'Admin',
      login,
      register,
      logout,
      checkAuthStatus,
      updateUser,
    }),
    [status, user, login, register, logout, checkAuthStatus, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth debe utilizarse dentro de un AuthProvider.');
  }

  return context;
}
