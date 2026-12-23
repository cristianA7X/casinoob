using Casinoob.Datos.Scaffold.Modelos;

namespace Casinoob.Datos.Interfaces;

public interface ITiradaRepository : IRepository<Tiradas, Guid>
{
    Task<List<Tiradas>> ObtenerPorUsuarioAsync(Guid usuarioId, int limite = 20, int offset = 0);
    Task<int> ContarPorUsuarioAsync(Guid usuarioId);
}
