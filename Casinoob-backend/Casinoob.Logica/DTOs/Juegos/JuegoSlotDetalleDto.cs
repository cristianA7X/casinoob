namespace Casinoob.Logica.DTOs.Juegos;

public class JuegoSlotDetalleDto : JuegoSlotResumenDto
{
    public List<SimboloDto> Simbolos { get; set; } = [];
}
