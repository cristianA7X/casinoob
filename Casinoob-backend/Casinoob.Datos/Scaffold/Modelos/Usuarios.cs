using System;
using System.Collections.Generic;

namespace Casinoob.Datos.Scaffold.Modelos;

public partial class Usuarios
{
    public Guid Id { get; set; }

    public string Email { get; set; } = null!;

    public string NombreUsuario { get; set; } = null!;

    public string PasswordHash { get; set; } = null!;

    public decimal Saldo { get; set; }

    public DateTime? UltimoBonoUtc { get; set; }

    public bool Activo { get; set; }

    public DateTime CreadoEnUtc { get; set; }

    public string Rol { get; set; } = "Jugador";

    public virtual ICollection<MovimientosSaldo> MovimientosSaldo { get; set; } = new List<MovimientosSaldo>();

    public virtual ICollection<RefreshTokens> RefreshTokens { get; set; } = new List<RefreshTokens>();

    public virtual ICollection<Tiradas> Tiradas { get; set; } = new List<Tiradas>();

    public virtual ICollection<UsuarioGirosGratis> UsuarioGirosGratis { get; set; } = new List<UsuarioGirosGratis>();
}
