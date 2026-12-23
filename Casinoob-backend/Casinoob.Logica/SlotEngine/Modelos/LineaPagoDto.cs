using System.Text.Json.Serialization;

namespace Casinoob.Logica.SlotEngine.Modelos;

public class LineaPagoDto
{
    [JsonPropertyName("id")]
    public string Id { get; set; } = string.Empty;

    [JsonPropertyName("name")]
    public string Nombre { get; set; } = string.Empty;

    [JsonPropertyName("positions")]
    public List<Posicion> Posiciones { get; set; } = new();

    [JsonPropertyName("color")]
    public string Color { get; set; } = string.Empty;
}
