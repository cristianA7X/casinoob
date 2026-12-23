using System.ComponentModel.DataAnnotations;

namespace Casinoob.Logica.DTOs.Juegos;

public class GirarRequestDto
{
    [Range(0, double.MaxValue, ErrorMessage = "La apuesta no puede ser negativa.")]
    public decimal Apuesta { get; set; }
}
