namespace Casinoob.Logica.DTOs.Usuario;

public class BonoResponseDto
{
    public decimal MontoAcreditado { get; set; }
    public decimal SaldoAnterior { get; set; }
    public decimal SaldoActual { get; set; }
    public DateTime ReclamadoEnUtc { get; set; }
    public DateTime ProximoBonoDisponibleUtc { get; set; }
}
