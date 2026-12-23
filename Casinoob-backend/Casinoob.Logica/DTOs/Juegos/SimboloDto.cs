namespace Casinoob.Logica.DTOs.Juegos;

public class SimboloDto
{
    public Guid Id { get; set; }
    public string Codigo { get; set; } = string.Empty;
    public string Icono { get; set; } = string.Empty;
    public decimal Valor { get; set; }
    public string Color { get; set; } = string.Empty;
    public bool EsWild { get; set; }
    public bool EsScatter { get; set; }
}
