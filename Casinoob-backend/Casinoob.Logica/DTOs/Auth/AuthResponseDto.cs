namespace Casinoob.Logica.DTOs.Auth;

public class AuthResponseDto
{
    public string AccessToken { get; set; } = string.Empty;
    public string RefreshToken { get; set; } = string.Empty;
    public DateTime ExpiraEnUtc { get; set; }
    public UsuarioAuthDto Usuario { get; set; } = new();
}

public class UsuarioAuthDto
{
    public Guid Id { get; set; }
    public string Email { get; set; } = string.Empty;
    public string NombreUsuario { get; set; } = string.Empty;
    public string Rol { get; set; } = string.Empty;
    public decimal Saldo { get; set; }
    public DateTime? UltimoBonoUtc { get; set; }
}
