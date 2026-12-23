using System;
using System.Collections.Generic;

namespace Casinoob.Datos.Scaffold.Modelos;

public partial class MovimientosSaldo
{
    public Guid Id { get; set; }

    public Guid UsuarioId { get; set; }

    public Guid? TiradaId { get; set; }

    public string Tipo { get; set; } = null!;

    public decimal Monto { get; set; }

    public decimal SaldoAnterior { get; set; }

    public decimal SaldoPosterior { get; set; }

    public string? Descripcion { get; set; }

    public DateTime FechaUtc { get; set; }

    public virtual Tiradas? Tirada { get; set; }

    public virtual Usuarios Usuario { get; set; } = null!;
}
