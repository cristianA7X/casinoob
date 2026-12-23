using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Repositorios;

public class GirosGratisRepository : Repository<UsuarioGirosGratis>, IGirosGratisRepository
{
    public GirosGratisRepository(CasinoobContext context) : base(context)
    {
    }

    public async Task<UsuarioGirosGratis?> ObtenerAsync(Guid usuarioId, string juegoSlotId)
    {
        return await _dbSet
            .FirstOrDefaultAsync(g => g.UsuarioId == usuarioId && g.JuegoSlotId == juegoSlotId);
    }

    public async Task<List<UsuarioGirosGratis>> ObtenerPorUsuarioAsync(Guid usuarioId)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(g => g.JuegoSlot)
            .Where(g => g.UsuarioId == usuarioId && g.CantidadRestante > 0)
            .ToListAsync();
    }
}
