using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Repositorios;

public class RefreshTokenRepository : Repository<RefreshTokens, Guid>, IRefreshTokenRepository
{
    public RefreshTokenRepository(CasinoobContext context) : base(context)
    {
    }

    public async Task<RefreshTokens?> ObtenerPorTokenHashAsync(string tokenHash)
    {
        return await _dbSet
            .Include(rt => rt.Usuario)
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash);
    }

    public async Task<List<RefreshTokens>> ObtenerActivosPorUsuarioAsync(Guid usuarioId)
    {
        var ahoraUtc = DateTime.UtcNow;

        return await _dbSet
            .AsNoTracking()
            .Where(rt => rt.UsuarioId == usuarioId
                      && rt.RevocadoEnUtc == null
                      && rt.ExpiraEnUtc > ahoraUtc)
            .OrderByDescending(rt => rt.CreadoEnUtc)
            .ToListAsync();
    }

    public async Task RevocarTodosPorUsuarioAsync(Guid usuarioId, DateTime revocadoEnUtc)
    {
        await _dbSet
            .Where(rt => rt.UsuarioId == usuarioId && rt.RevocadoEnUtc == null)
            .ExecuteUpdateAsync(setters => setters
                .SetProperty(rt => rt.RevocadoEnUtc, revocadoEnUtc));
    }
}
