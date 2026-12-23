namespace Casinoob.Logica.DTOs.Usuario;

public class MovimientoSaldoDto
{
    public Guid Id { get; set; }
    public Guid? TiradaId { get; set; }
    public string Tipo { get; set; } = string.Empty;
    public decimal Monto { get; set; }
    public decimal SaldoAnterior { get; set; }
    public decimal SaldoPosterior { get; set; }
    public string? Descripcion { get; set; }
    public DateTime FechaUtc { get; set; }
}
