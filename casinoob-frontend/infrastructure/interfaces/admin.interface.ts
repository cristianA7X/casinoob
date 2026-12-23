import type { RolUsuario } from "./auth.interface";

export interface UsuarioAdmin {
  id: string;
  email: string;
  nombreUsuario: string;
  rol: RolUsuario;
  saldo: number;
  activo: boolean;
  ultimoBonoUtc: string | null;
  creadoEnUtc: string;
}

export interface ListarUsuariosParams {
  busqueda?: string;
  limite?: number;
  offset?: number;
}

export interface AjustarFichasRequest {
  monto: number;
  motivo: string;
}

export interface AjusteFichasResponse {
  usuarioId: string;
  nombreUsuario: string;
  movimientoId: string;
  monto: number;
  saldoAnterior: number;
  saldoActual: number;
  descripcion: string;
  fechaUtc: string;
}

export interface CambiarEstadoUsuarioRequest {
  activo: boolean;
}
