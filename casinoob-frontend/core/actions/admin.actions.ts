import { casinoobApi } from '../../infrastructure/api/casinoob.api';
import type {
  AjustarFichasRequest,
  AjusteFichasResponse,
  CambiarEstadoUsuarioRequest,
  ListarUsuariosParams,
  ResultadoPaginado,
  UsuarioAdmin,
} from '../../infrastructure/interfaces';

export const listarUsuariosAction = async (
  params: ListarUsuariosParams = {}
): Promise<ResultadoPaginado<UsuarioAdmin>> => {
  const { busqueda, limite = 20, offset = 0 } = params;
  const busquedaLimpia = busqueda?.trim();

  const { data } = await casinoobApi.get<ResultadoPaginado<UsuarioAdmin>>(
    '/api/admin/usuarios',
    {
      params: {
        ...(busquedaLimpia ? { busqueda: busquedaLimpia } : {}),
        limite,
        offset,
      },
    }
  );

  return data;
};

export const ajustarFichasAction = async (
  usuarioId: string,
  payload: AjustarFichasRequest
): Promise<AjusteFichasResponse> => {
  const body: AjustarFichasRequest = {
    monto: payload.monto,
    motivo: payload.motivo.trim(),
  };

  const { data } = await casinoobApi.post<AjusteFichasResponse>(
    `/api/admin/usuarios/${encodeURIComponent(usuarioId)}/fichas`,
    body
  );

  return data;
};

export const cambiarEstadoUsuarioAction = async (
  usuarioId: string,
  payload: CambiarEstadoUsuarioRequest
): Promise<UsuarioAdmin> => {
  const body: CambiarEstadoUsuarioRequest = {
    activo: payload.activo,
  };

  const { data } = await casinoobApi.patch<UsuarioAdmin>(
    `/api/admin/usuarios/${encodeURIComponent(usuarioId)}/estado`,
    body
  );

  return data;
};
