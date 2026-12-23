using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Repositorios;

public class TiradaRepository : Repository<Tiradas, Guid>, ITiradaRepository
{
    public TiradaRepository(CasinoobContext context) : base(context)
    {
    }

    public override async Task<Tiradas?> ObtenerPorIdAsync(Guid id)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(t => t.JuegoSlot)
            .FirstOrDefaultAsync(t => t.Id == id);
    }

    public async Task<List<Tiradas>> ObtenerPorUsuarioAsync(Guid usuarioId, int limite = 20, int offset = 0)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(t => t.JuegoSlot)
            .Where(t => t.UsuarioId == usuarioId)
            .OrderByDescending(t => t.FechaUtc)
            .Skip(offset)
            .Take(limite)
            .ToListAsync();
    }

    public async Task<int> ContarPorUsuarioAsync(Guid usuarioId)
    {
        return await _dbSet
            .AsNoTracking()
            .CountAsync(t => t.UsuarioId == usuarioId);
    }
}
