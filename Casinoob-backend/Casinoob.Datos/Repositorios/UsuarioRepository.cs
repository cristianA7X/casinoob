using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Datos.Repositorios;

public class UsuarioRepository : Repository<Usuarios, Guid>, IUsuarioRepository
{
    public UsuarioRepository(CasinoobContext context) : base(context)
    {
    }

    public async Task<Usuarios?> ObtenerPorIdConBloqueoAsync(Guid id)
    {
        if (_context.Database.CurrentTransaction is null)
        {
            throw new InvalidOperationException(
                "ObtenerPorIdConBloqueoAsync debe ejecutarse dentro de una transacción activa (IUnitOfWork.BeginTransactionAsync).");
        }

        // Si el usuario ya había sido leído antes en el mismo request, lo desvinculamos para que EF Core
        // materialice el saldo fresco que devuelve PostgreSQL tras adquirir el bloqueo FOR UPDATE.
        var entradaLocal = _context.ChangeTracker.Entries<Usuarios>()
            .FirstOrDefault(e => e.Entity.Id == id);

        if (entradaLocal is not null && entradaLocal.State == EntityState.Unchanged)
        {
            entradaLocal.State = EntityState.Detached;
        }

        var resultado = await _dbSet
            .FromSqlInterpolated($"SELECT * FROM usuarios WHERE id = {id} FOR UPDATE")
            .ToListAsync();

        return resultado.FirstOrDefault();
    }

    public async Task<Usuarios?> ObtenerPorEmailAsync(string email)
    {
        var emailNormalizado = email.Trim().ToLower();

        return await _dbSet
            .FirstOrDefaultAsync(u => u.Email.ToLower() == emailNormalizado);
    }

    public async Task<Usuarios?> ObtenerPorNombreUsuarioAsync(string nombreUsuario)
    {
        var nombreNormalizado = nombreUsuario.Trim().ToLower();

        return await _dbSet
            .FirstOrDefaultAsync(u => u.NombreUsuario.ToLower() == nombreNormalizado);
    }

    public async Task<bool> ExisteEmailAsync(string email)
    {
        var emailNormalizado = email.Trim().ToLower();

        return await _dbSet
            .AsNoTracking()
            .AnyAsync(u => u.Email.ToLower() == emailNormalizado);
    }

    public async Task<bool> ExisteNombreUsuarioAsync(string nombreUsuario)
    {
        var nombreNormalizado = nombreUsuario.Trim().ToLower();

        return await _dbSet
            .AsNoTracking()
            .AnyAsync(u => u.NombreUsuario.ToLower() == nombreNormalizado);
    }

    public async Task<IReadOnlyList<Usuarios>> ListarAsync(string? busqueda, int limite, int offset)
    {
        return await ConstruirConsultaFiltrada(busqueda)
            .OrderByDescending(u => u.CreadoEnUtc)
            .ThenBy(u => u.Id)
            .Skip(offset)
            .Take(limite)
            .ToListAsync();
    }

    public async Task<int> ContarAsync(string? busqueda)
    {
        return await ConstruirConsultaFiltrada(busqueda)
            .CountAsync();
    }

    private IQueryable<Usuarios> ConstruirConsultaFiltrada(string? busqueda)
    {
        var query = _dbSet.AsNoTracking();

        if (!string.IsNullOrWhiteSpace(busqueda))
        {
            var patron = $"%{busqueda.Trim()}%";
            query = query.Where(u =>
                EF.Functions.ILike(u.Email, patron) ||
                EF.Functions.ILike(u.NombreUsuario, patron));
        }

        return query;
    }
}
