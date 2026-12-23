namespace Casinoob.Datos.Interfaces;

public interface IRepository<T> where T : class
{
    Task<List<T>> ObtenerTodosAsync();
    Task<T> CrearAsync(T entidad);
    Task CrearRangoAsync(IEnumerable<T> entidades);
    Task ActualizarAsync(T entidad);
    Task EliminarAsync(T entidad);
}

public interface IRepository<T, TId> : IRepository<T>
    where T : class
    where TId : notnull
{
    Task<T?> ObtenerPorIdAsync(TId id);
}
