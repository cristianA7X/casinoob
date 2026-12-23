namespace Casinoob.Logica.DTOs.Comun;

public class ResultadoPaginadoDto<T>
{
    public List<T> Items { get; set; } = [];
    public int Total { get; set; }
    public int Limite { get; set; }
    public int Offset { get; set; }
}
