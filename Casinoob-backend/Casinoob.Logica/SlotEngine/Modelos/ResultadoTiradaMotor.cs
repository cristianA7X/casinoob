namespace Casinoob.Logica.SlotEngine.Modelos;

public class ResultadoTiradaMotor
{
    public List<List<SimboloMotor>> Grilla { get; set; } = new();
    public decimal PremioTotal { get; set; }
    public decimal PremioScatter { get; set; }
    public List<LineaPagoDto> LineasGanadoras { get; set; } = new();
    public int WildsUsados { get; set; }
    public int ScattersEncontrados { get; set; }
    public int GirosGratisGanados { get; set; }
}
