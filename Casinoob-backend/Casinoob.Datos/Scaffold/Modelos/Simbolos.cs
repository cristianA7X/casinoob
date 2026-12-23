using System;
using System.Collections.Generic;

namespace Casinoob.Datos.Scaffold.Modelos;

public partial class Simbolos
{
    public Guid Id { get; set; }

    public string JuegoSlotId { get; set; } = null!;

    public string Codigo { get; set; } = null!;

    public string Icono { get; set; } = null!;

    public decimal Valor { get; set; }

    public decimal Probabilidad { get; set; }

    public string Color { get; set; } = null!;

    public bool EsWild { get; set; }

    public bool EsScatter { get; set; }

    public virtual JuegosSlot JuegoSlot { get; set; } = null!;
}
