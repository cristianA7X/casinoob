using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Contexto;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Repositorios;

public class Repository<T> : IRepository<T> where T : class
{
    protected readonly CasinoobContext _context;
    protected readonly DbSet<T> _dbSet;

    public Repository(CasinoobContext context)
    {
        _context = context;
        _dbSet = context.Set<T>();
    }

    public virtual async Task<List<T>> ObtenerTodosAsync()
    {
        return await _dbSet
            .AsNoTracking()
            .ToListAsync();
    }

    public virtual async Task<T> CrearAsync(T entidad)
    {
        _dbSet.Add(entidad);
        await _context.SaveChangesAsync();
        return entidad;
    }

    public virtual async Task CrearRangoAsync(IEnumerable<T> entidades)
    {
        _dbSet.AddRange(entidades);
        await _context.SaveChangesAsync();
    }

    public virtual async Task ActualizarAsync(T entidad)
    {
        _dbSet.Update(entidad);
        await _context.SaveChangesAsync();
    }

    public virtual async Task EliminarAsync(T entidad)
    {
        _dbSet.Remove(entidad);
        await _context.SaveChangesAsync();
    }
}

public class Repository<T, TId> : Repository<T>, IRepository<T, TId>
    where T : class
    where TId : notnull
{
    public Repository(CasinoobContext context) : base(context)
    {
    }

    public virtual async Task<T?> ObtenerPorIdAsync(TId id)
    {
        return await _dbSet.FindAsync(id);
    }
}
