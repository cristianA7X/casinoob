using Casinoob.Logica.DTOs.Juegos;

namespace Casinoob.Logica.Servicios.Slots;

public interface ISlotService
{
    Task<List<JuegoSlotResumenDto>> ListarJuegosAsync(Guid? usuarioId = null);

    Task<JuegoSlotDetalleDto> ObtenerJuegoPorIdAsync(string juegoId, Guid? usuarioId = null);

    Task<GirarResponseDto> GirarAsync(Guid usuarioId, string juegoId, GirarRequestDto request);
}
