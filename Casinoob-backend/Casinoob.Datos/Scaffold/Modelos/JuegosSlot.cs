using System;
using System.Collections.Generic;

namespace Casinoob.Datos.Scaffold.Modelos;

public partial class JuegosSlot
{
    public string Id { get; set; } = null!;

    public string Nombre { get; set; } = null!;

    public string Descripcion { get; set; } = null!;

    public string Icono { get; set; } = null!;

    public string ColorAcento { get; set; } = null!;

    public int Reels { get; set; }

    public int Rows { get; set; }

    public decimal WinRate { get; set; }

    public decimal ApuestaMin { get; set; }

    public decimal ApuestaMax { get; set; }

    public decimal PasoApuesta { get; set; }

    public bool Activo { get; set; }

    public virtual ICollection<Simbolos> Simbolos { get; set; } = new List<Simbolos>();

    public virtual ICollection<Tiradas> Tiradas { get; set; } = new List<Tiradas>();

    public virtual ICollection<UsuarioGirosGratis> UsuarioGirosGratis { get; set; } = new List<UsuarioGirosGratis>();
}
