using Casinoob.Datos.Scaffold.Modelos;

namespace Casinoob.Datos.Interfaces;

public interface IRefreshTokenRepository : IRepository<RefreshTokens, Guid>
{
    Task<RefreshTokens?> ObtenerPorTokenHashAsync(string tokenHash);
    Task<List<RefreshTokens>> ObtenerActivosPorUsuarioAsync(Guid usuarioId);
    Task RevocarTodosPorUsuarioAsync(Guid usuarioId, DateTime revocadoEnUtc);
}
