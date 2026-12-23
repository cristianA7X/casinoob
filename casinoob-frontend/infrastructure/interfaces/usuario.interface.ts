import { RolUsuario } from './auth.interface';

export interface ResultadoPaginado<T> {
  items: T[];
  total: number;
  limite: number;
  offset: number;
}

export interface PerfilUsuario {
  id: string;
  email: string;
  nombreUsuario: string;
  rol: RolUsuario;
  saldo: number;
  ultimoBonoUtc: string | null;
  puedeReclamarBono: boolean;
  proximoBonoDisponibleUtc: string | null;
  creadoEnUtc: string;
}

export interface BonoResponse {
  montoAcreditado: number;
  saldoAnterior: number;
  saldoActual: number;
  reclamadoEnUtc: string;
  proximoBonoDisponibleUtc: string;
}

export interface HistorialTirada {
  id: string;
  juegoSlotId: string;
  juegoNombre: string;
  juegoIcono: string;
  apuesta: number;
  premioTotal: number;
  premioScatter: number;
  fueGiroGratis: boolean;
  girosGratisGanados: number;
  wildsUsados: number;
  scattersEncontrados: number;
  fechaUtc: string;
}

export type TipoMovimientoSaldo =
  | 'BonoInicial'
  | 'Bono12h'
  | 'Apuesta'
  | 'Premio'
  | 'AjusteAdmin'
  | (string & {});

export interface MovimientoSaldo {
  id: string;
  tiradaId: string | null;
  tipo: TipoMovimientoSaldo;
  monto: number;
  saldoAnterior: number;
  saldoPosterior: number;
  descripcion: string | null;
  fechaUtc: string;
}
