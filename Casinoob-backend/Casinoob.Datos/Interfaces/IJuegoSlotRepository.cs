using Casinoob.Datos.Scaffold.Modelos;

namespace Casinoob.Datos.Interfaces;

public interface IJuegoSlotRepository : IRepository<JuegosSlot, string>
{
    Task<List<JuegosSlot>> ObtenerActivosAsync();
    Task<JuegosSlot?> ObtenerPorIdConSimbolosAsync(string id);
}
