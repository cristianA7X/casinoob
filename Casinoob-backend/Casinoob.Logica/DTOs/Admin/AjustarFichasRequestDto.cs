using System.ComponentModel.DataAnnotations;

namespace Casinoob.Logica.DTOs.Admin;

public class AjustarFichasRequestDto
{
    public decimal Monto { get; set; }

    [Required(ErrorMessage = "El motivo del ajuste es obligatorio.")]
    [StringLength(200, MinimumLength = 3, ErrorMessage = "El motivo debe tener entre 3 y 200 caracteres.")]
    public string Motivo { get; set; } = string.Empty;
}
