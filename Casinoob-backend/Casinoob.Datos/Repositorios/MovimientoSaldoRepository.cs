using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Repositorios;

public class MovimientoSaldoRepository : Repository<MovimientosSaldo, Guid>, IMovimientoSaldoRepository
{
    public MovimientoSaldoRepository(CasinoobContext context) : base(context)
    {
    }

    public async Task<List<MovimientosSaldo>> ObtenerPorUsuarioAsync(Guid usuarioId, int limite = 20, int offset = 0)
    {
        return await _dbSet
            .AsNoTracking()
            .Where(m => m.UsuarioId == usuarioId)
            .OrderByDescending(m => m.FechaUtc)
            .Skip(offset)
            .Take(limite)
            .ToListAsync();
    }

    public async Task<int> ContarPorUsuarioAsync(Guid usuarioId)
    {
        return await _dbSet
            .AsNoTracking()
            .CountAsync(m => m.UsuarioId == usuarioId);
    }
}
