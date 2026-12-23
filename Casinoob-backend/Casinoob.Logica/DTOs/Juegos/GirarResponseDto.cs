using Casinoob.Logica.SlotEngine.Modelos;

namespace Casinoob.Logica.DTOs.Juegos;

public class GirarResponseDto
{
    public Guid TiradaId { get; set; }
    public string JuegoSlotId { get; set; } = string.Empty;
    public List<List<SimboloDto>> Grilla { get; set; } = [];
    public List<LineaPagoDto> LineasGanadoras { get; set; } = [];
    public decimal Apuesta { get; set; }
    public decimal PremioTotal { get; set; }
    public decimal PremioScatter { get; set; }
    public bool FueGiroGratis { get; set; }
    public int ScattersEncontrados { get; set; }
    public int WildsUsados { get; set; }
    public int GirosGratisGanados { get; set; }
    public int GirosGratisRestantes { get; set; }
    public decimal ApuestaBase { get; set; }
    public decimal SaldoAnterior { get; set; }
    public decimal SaldoActual { get; set; }
    public DateTime FechaUtc { get; set; }
}
