namespace Casinoob.Logica.DTOs.Juegos;

public class JuegoSlotResumenDto
{
    public string Id { get; set; } = string.Empty;
    public string Nombre { get; set; } = string.Empty;
    public string Descripcion { get; set; } = string.Empty;
    public string Icono { get; set; } = string.Empty;
    public string ColorAcento { get; set; } = string.Empty;
    public int Reels { get; set; }
    public int Rows { get; set; }
    public decimal ApuestaMin { get; set; }
    public decimal ApuestaMax { get; set; }
    public decimal PasoApuesta { get; set; }
    public int GirosGratisRestantes { get; set; }
    public decimal ApuestaBase { get; set; }
}
