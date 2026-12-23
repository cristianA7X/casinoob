namespace Casinoob.Logica.DTOs.Admin;

public class AjusteFichasResponseDto
{
    public Guid UsuarioId { get; set; }
    public string NombreUsuario { get; set; } = string.Empty;
    public Guid MovimientoId { get; set; }
    public decimal Monto { get; set; }
    public decimal SaldoAnterior { get; set; }
    public decimal SaldoActual { get; set; }
    public string Descripcion { get; set; } = string.Empty;
    public DateTime FechaUtc { get; set; }
}
