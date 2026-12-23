namespace Casinoob.Logica.DTOs.Usuario;

public class PerfilUsuarioDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string NombreUsuario { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
    public decimal Saldo { get; set; }
    public DateTime? UltimoBonoUtc { get; set; }
    public bool PuedeReclamarBono { get; set; }
    public DateTime? ProximoBonoDisponibleUtc { get; set; }
    public DateTime CreadoEnUtc { get; set; }
}
