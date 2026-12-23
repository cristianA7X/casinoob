import { casinoobApi } from '../../infrastructure/api/casinoob.api';
import type {
  GirarRequest,
  GirarResponse,
  JuegoSlotDetalle,
  JuegoSlotResumen,
} from '../../infrastructure/interfaces';

export const listarJuegosAction = async (): Promise<JuegoSlotResumen[]> => {
  const { data } = await casinoobApi.get<JuegoSlotResumen[]>('/api/slots');
  return data;
};

export const obtenerJuegoPorIdAction = async (
  juegoId: string
): Promise<JuegoSlotDetalle> => {
  const { data } = await casinoobApi.get<JuegoSlotDetalle>(
    `/api/slots/${encodeURIComponent(juegoId)}`
  );
  return data;
};

export const girarSlotAction = async (
  juegoId: string,
  apuesta: number
): Promise<GirarResponse> => {
  const body: GirarRequest = { apuesta };
  const { data } = await casinoobApi.post<GirarResponse>(
    `/api/slots/${encodeURIComponent(juegoId)}/girar`,
    body
  );
  return data;
};
