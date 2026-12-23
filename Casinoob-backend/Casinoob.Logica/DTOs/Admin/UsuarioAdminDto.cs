namespace Casinoob.Logica.DTOs.Admin;

public class UsuarioAdminDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string NombreUsuario { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
    public decimal Saldo { get; set; }
    public bool Activo { get; set; }
    public DateTime? UltimoBonoUtc { get; set; }
    public DateTime CreadoEnUtc { get; set; }
}
