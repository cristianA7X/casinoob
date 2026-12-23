using System.Text.Json.Serialization;

namespace Casinoob.Logica.SlotEngine.Modelos;

public class Posicion
{
    [JsonPropertyName("reel")]
    public int Reel { get; set; }

    [JsonPropertyName("row")]
    public int Row { get; set; }
}
