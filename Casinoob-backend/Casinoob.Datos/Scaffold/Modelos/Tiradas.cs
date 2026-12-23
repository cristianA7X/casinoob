using System;
using System.Collections.Generic;

namespace Casinoob.Datos.Scaffold.Modelos;

public partial class Tiradas
{
    public Guid Id { get; set; }

    public Guid UsuarioId { get; set; }

    public string JuegoSlotId { get; set; } = null!;

    public decimal Apuesta { get; set; }

    public decimal PremioTotal { get; set; }

    public decimal PremioScatter { get; set; }

    public bool FueGiroGratis { get; set; }

    public int ScattersEncontrados { get; set; }

    public int WildsUsados { get; set; }

    public int GirosGratisGanados { get; set; }

    public string GrillaJson { get; set; } = null!;

    public string LineasGanadorasJson { get; set; } = null!;

    public DateTime FechaUtc { get; set; }

    public virtual JuegosSlot JuegoSlot { get; set; } = null!;

    public virtual ICollection<MovimientosSaldo> MovimientosSaldo { get; set; } = new List<MovimientosSaldo>();

    public virtual Usuarios Usuario { get; set; } = null!;
}
