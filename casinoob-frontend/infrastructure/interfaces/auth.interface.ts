export type RolUsuario = 'Admin' | 'Jugador';

export interface RegisterRequest {
  email: string;
  nombreUsuario: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshTokenRequest {
  refreshToken: string;
}

export interface UsuarioAuth {
  id: string;
  email: string;
  nombreUsuario: string;
  rol: RolUsuario;
  saldo: number;
  ultimoBonoUtc: string | null;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  expiraEnUtc: string;
  usuario: UsuarioAuth;
}
