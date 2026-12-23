import type { LineaPago } from "./linea-pago.interface";
import type { Simbolo } from "./simbolo.interface";

export interface GirarRequest {
  apuesta: number;
}

export interface GirarResponse {
  tiradaId: string;
  juegoSlotId: string;
  grilla: Simbolo[][];
  lineasGanadoras: LineaPago[];
  apuesta: number;
  premioTotal: number;
  premioScatter: number;
  fueGiroGratis: boolean;
  scattersEncontrados: number;
  wildsUsados: number;
  girosGratisGanados: number;
  girosGratisRestantes: number;
  apuestaBase: number;
  saldoAnterior: number;
  saldoActual: number;
  fechaUtc: string;
}

export type ResultadoTirada = GirarResponse;
