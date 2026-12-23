using System;
using System.Collections.Generic;

namespace Casinoob.Datos.Scaffold.Modelos;

public partial class UsuarioGirosGratis
{
    public Guid UsuarioId { get; set; }

    public string JuegoSlotId { get; set; } = null!;

    public int CantidadRestante { get; set; }

    public decimal ApuestaBase { get; set; }

    public DateTime ActualizadoEnUtc { get; set; }

    public virtual JuegosSlot JuegoSlot { get; set; } = null!;

    public virtual Usuarios Usuario { get; set; } = null!;
}
