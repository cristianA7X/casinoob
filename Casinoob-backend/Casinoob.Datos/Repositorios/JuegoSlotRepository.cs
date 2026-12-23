using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Repositorios;

public class JuegoSlotRepository : Repository<JuegosSlot, string>, IJuegoSlotRepository
{
    public JuegoSlotRepository(CasinoobContext context) : base(context)
    {
    }

    public async Task<List<JuegosSlot>> ObtenerActivosAsync()
    {
        return await _dbSet
            .AsNoTracking()
            .Where(j => j.Activo)
            .OrderBy(j => j.Nombre)
            .ToListAsync();
    }

    public async Task<JuegosSlot?> ObtenerPorIdConSimbolosAsync(string id)
    {
        return await _dbSet
            .AsNoTracking()
            .Include(j => j.Simbolos)
            .FirstOrDefaultAsync(j => j.Id == id);
    }
}
