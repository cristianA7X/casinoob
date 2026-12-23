import { casinoobApi } from '../../infrastructure/api/casinoob.api';
import type {
  BonoResponse,
  HistorialTirada,
  MovimientoSaldo,
  PerfilUsuario,
  ResultadoPaginado,
} from '../../infrastructure/interfaces';

export interface PaginacionParams {
  limite?: number;
  offset?: number;
}

export const obtenerPerfilAction = async (): Promise<PerfilUsuario> => {
  const { data } = await casinoobApi.get<PerfilUsuario>('/api/usuario/perfil');
  return data;
};

export const reclamarBonoAction = async (): Promise<BonoResponse> => {
  const { data } = await casinoobApi.post<BonoResponse>('/api/usuario/bono');
  return data;
};

export const obtenerHistorialAction = async (
  params: PaginacionParams = {}
): Promise<ResultadoPaginado<HistorialTirada>> => {
  const { limite = 20, offset = 0 } = params;
  const { data } = await casinoobApi.get<ResultadoPaginado<HistorialTirada>>(
    '/api/usuario/historial',
    {
      params: { limite, offset },
    }
  );
  return data;
};

export const obtenerMovimientosAction = async (
  params: PaginacionParams = {}
): Promise<ResultadoPaginado<MovimientoSaldo>> => {
  const { limite = 20, offset = 0 } = params;
  const { data } = await casinoobApi.get<ResultadoPaginado<MovimientoSaldo>>(
    '/api/usuario/movimientos',
    {
      params: { limite, offset },
    }
  );
  return data;
};
