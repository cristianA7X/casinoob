using Casinoob.Datos.Scaffold.Modelos;

namespace Casinoob.Datos.Interfaces;

public interface IGirosGratisRepository : IRepository<UsuarioGirosGratis>
{
    Task<UsuarioGirosGratis?> ObtenerAsync(Guid usuarioId, string juegoSlotId);
    Task<List<UsuarioGirosGratis>> ObtenerPorUsuarioAsync(Guid usuarioId);
}
