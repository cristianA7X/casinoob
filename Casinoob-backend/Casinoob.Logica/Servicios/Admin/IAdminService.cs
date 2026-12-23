using Casinoob.Logica.DTOs.Admin;
using Casinoob.Logica.DTOs.Comun;

namespace Casinoob.Logica.Servicios.Admin;

public interface IAdminService
{
    Task<ResultadoPaginadoDto<UsuarioAdminDto>> ListarUsuariosAsync(
        string? busqueda = null,
        int limite = 20,
        int offset = 0);

    Task<AjusteFichasResponseDto> AjustarFichasAsync(
        Guid usuarioId,
        AjustarFichasRequestDto request);

    Task<UsuarioAdminDto> CambiarEstadoUsuarioAsync(
        Guid usuarioId,
        Guid adminId,
        CambiarEstadoUsuarioRequestDto request);
}
