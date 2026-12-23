namespace Casinoob.Logica.SlotEngine.Modelos;

public class SimboloMotor
{
    public string Codigo { get; set; } = string.Empty;
    public string Icono { get; set; } = string.Empty;
    public decimal Valor { get; set; }
    public decimal Probabilidad { get; set; }
    public string Color { get; set; } = string.Empty;
    public bool EsWild { get; set; }
    public bool EsScatter { get; set; }
}
