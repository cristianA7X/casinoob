using Casinoob.Datos.Scaffold.Modelos;

namespace Casinoob.Datos.Interfaces;

public interface IMovimientoSaldoRepository : IRepository<MovimientosSaldo, Guid>
{
    Task<List<MovimientosSaldo>> ObtenerPorUsuarioAsync(Guid usuarioId, int limite = 20, int offset = 0);
    Task<int> ContarPorUsuarioAsync(Guid usuarioId);
}
