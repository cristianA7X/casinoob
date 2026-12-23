namespace Casinoob.Logica.DTOs.Usuario;

public class HistorialTiradaDto
{
    public Guid Id { get; set; }
    public string JuegoSlotId { get; set; } = string.Empty;
    public string JuegoNombre { get; set; } = string.Empty;
    public string JuegoIcono { get; set; } = string.Empty;
    public decimal Apuesta { get; set; }
    public decimal PremioTotal { get; set; }
    public decimal PremioScatter { get; set; }
    public bool FueGiroGratis { get; set; }
    public int GirosGratisGanados { get; set; }
    public int WildsUsados { get; set; }
    public int ScattersEncontrados { get; set; }
    public DateTime FechaUtc { get; set; }
}
