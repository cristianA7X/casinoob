using Casinoob.Datos.Scaffold.Modelos;

namespace Casinoob.Datos.Interfaces;

public interface IUsuarioRepository : IRepository<Usuarios, Guid>
{
    Task<Usuarios?> ObtenerPorIdConBloqueoAsync(Guid id);
    Task<Usuarios?> ObtenerPorEmailAsync(string email);
    Task<Usuarios?> ObtenerPorNombreUsuarioAsync(string nombreUsuario);
    Task<bool> ExisteEmailAsync(string email);
    Task<bool> ExisteNombreUsuarioAsync(string nombreUsuario);
    Task<IReadOnlyList<Usuarios>> ListarAsync(string? busqueda, int limite, int offset);
    Task<int> ContarAsync(string? busqueda);
}
