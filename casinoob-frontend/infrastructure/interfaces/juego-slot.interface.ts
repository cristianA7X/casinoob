import type { Simbolo } from "./simbolo.interface";

export interface JuegoSlotResumen {
  id: string;
  nombre: string;
  descripcion: string;
  icono: string;
  colorAcento: string;
  reels: number;
  rows: number;
  apuestaMin: number;
  apuestaMax: number;
  pasoApuesta: number;
  girosGratisRestantes: number;
  apuestaBase: number;
}

export interface JuegoSlotDetalle extends JuegoSlotResumen {
  simbolos: Simbolo[];
}

export type JuegoSlot = JuegoSlotDetalle;
