using System;
using System.Collections.Generic;

namespace Casinoob.Datos.Scaffold.Modelos;

public partial class RefreshTokens
{
    public Guid Id { get; set; }

    public Guid UsuarioId { get; set; }

    public string TokenHash { get; set; } = null!;

    public DateTime ExpiraEnUtc { get; set; }

    public DateTime? RevocadoEnUtc { get; set; }

    public DateTime CreadoEnUtc { get; set; }

    public virtual Usuarios Usuario { get; set; } = null!;
}
