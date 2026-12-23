using Casinoob.Logica.DTOs.Comun;
using Casinoob.Logica.DTOs.Usuario;

namespace Casinoob.Logica.Servicios.Usuario;

public interface IUsuarioService
{
    Task<PerfilUsuarioDto> ObtenerPerfilAsync(Guid usuarioId);

    Task<BonoResponseDto> ReclamarBonoAsync(Guid usuarioId);

    Task<ResultadoPaginadoDto<HistorialTiradaDto>> ObtenerHistorialAsync(
        Guid usuarioId,
        int limite = 20,
        int offset = 0);

    Task<ResultadoPaginadoDto<MovimientoSaldoDto>> ObtenerMovimientosAsync(
        Guid usuarioId,
        int limite = 20,
        int offset = 0);
}
