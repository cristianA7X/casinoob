using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Modelos;
using Casinoob.Logica.DTOs.Comun;
using Casinoob.Logica.DTOs.Usuario;
using Casinoob.Logica.Excepciones;

namespace Casinoob.Logica.Servicios.Usuario;

public class UsuarioService : IUsuarioService
{
    private const decimal MontoBono = 50.00m;
    private const string TipoMovimientoBono12h = "Bono12h";
    private const string RolPorDefecto = "Jugador";
    private const int MaxLimitePaginacion = 100;
    private static readonly TimeSpan CooldownBono = TimeSpan.FromHours(12);

    private readonly IUnitOfWork _unitOfWork;
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly ITiradaRepository _tiradaRepository;
    private readonly IMovimientoSaldoRepository _movimientoSaldoRepository;

    public UsuarioService(
        IUnitOfWork unitOfWork,
        IUsuarioRepository usuarioRepository,
        ITiradaRepository tiradaRepository,
        IMovimientoSaldoRepository movimientoSaldoRepository)
    {
        _unitOfWork = unitOfWork;
        _usuarioRepository = usuarioRepository;
        _tiradaRepository = tiradaRepository;
        _movimientoSaldoRepository = movimientoSaldoRepository;
    }

    public async Task<PerfilUsuarioDto> ObtenerPerfilAsync(Guid usuarioId)
    {
        var usuario = await _usuarioRepository.ObtenerPorIdAsync(usuarioId);
        if (usuario is null)
        {
            throw new RecursoNoEncontradoException("Usuario no encontrado.");
        }

        DateTime ahoraUtc = DateTime.UtcNow;
        DateTime? proximoBonoUtc = usuario.UltimoBonoUtc?.Add(CooldownBono);
        bool puedeReclamar = !proximoBonoUtc.HasValue || proximoBonoUtc.Value <= ahoraUtc;

        return new PerfilUsuarioDto
        {
            Id = usuario.Id,
            Email = usuario.Email,
            NombreUsuario = usuario.NombreUsuario,
            Rol = string.IsNullOrWhiteSpace(usuario.Rol) ? RolPorDefecto : usuario.Rol,
            Saldo = usuario.Saldo,
            UltimoBonoUtc = usuario.UltimoBonoUtc,
            PuedeReclamarBono = puedeReclamar,
            ProximoBonoDisponibleUtc = puedeReclamar ? null : proximoBonoUtc,
            CreadoEnUtc = usuario.CreadoEnUtc
        };
    }

    public async Task<BonoResponseDto> ReclamarBonoAsync(Guid usuarioId)
    {
        await _unitOfWork.BeginTransactionAsync();

        try
        {
            var usuario = await _usuarioRepository.ObtenerPorIdConBloqueoAsync(usuarioId);
            if (usuario is null)
            {
                throw new RecursoNoEncontradoException("Usuario no encontrado.");
            }

            if (!usuario.Activo)
            {
                throw new NoAutorizadoException("La cuenta se encuentra desactivada.");
            }

            DateTime ahoraUtc = DateTime.UtcNow;

            if (usuario.UltimoBonoUtc.HasValue)
            {
                DateTime proximoDisponibleUtc = usuario.UltimoBonoUtc.Value.Add(CooldownBono);
                if (proximoDisponibleUtc > ahoraUtc)
                {
                    TimeSpan restante = proximoDisponibleUtc - ahoraUtc;
                    int horas = (int)restante.TotalHours;
                    int minutos = (int)Math.Ceiling(restante.Minutes + (restante.Seconds / 60.0));

                    if (minutos == 60)
                    {
                        horas++;
                        minutos = 0;
                    }

                    throw new BonoEnCooldownException(
                        $"Podés reclamar otro bono en {horas}h {minutos}m.",
                        proximoDisponibleUtc);
                }
            }

            decimal saldoAnterior = usuario.Saldo;
            decimal saldoActual = Math.Round(saldoAnterior + MontoBono, 2, MidpointRounding.AwayFromZero);

            usuario.Saldo = saldoActual;
            usuario.UltimoBonoUtc = ahoraUtc;

            var movimiento = new MovimientosSaldo
            {
                Id = Guid.NewGuid(),
                UsuarioId = usuario.Id,
                TiradaId = null,
                Tipo = TipoMovimientoBono12h,
                Monto = MontoBono,
                SaldoAnterior = saldoAnterior,
                SaldoPosterior = saldoActual,
                Descripcion = "Bono gratuito cada 12 horas",
                FechaUtc = ahoraUtc
            };

            await _movimientoSaldoRepository.CrearAsync(movimiento);
            await _unitOfWork.SaveChangesAsync();
            await _unitOfWork.CommitAsync();

            return new BonoResponseDto
            {
                MontoAcreditado = MontoBono,
                SaldoAnterior = saldoAnterior,
                SaldoActual = saldoActual,
                ReclamadoEnUtc = ahoraUtc,
                ProximoBonoDisponibleUtc = ahoraUtc.Add(CooldownBono)
            };
        }
        catch
        {
            await _unitOfWork.RollbackAsync();
            throw;
        }
    }

    public async Task<ResultadoPaginadoDto<HistorialTiradaDto>> ObtenerHistorialAsync(
        Guid usuarioId,
        int limite = 20,
        int offset = 0)
    {
        int limiteValidado = Math.Clamp(limite, 1, MaxLimitePaginacion);
        int offsetValidado = Math.Max(0, offset);

        var tiradas = await _tiradaRepository.ObtenerPorUsuarioAsync(
            usuarioId,
            limiteValidado,
            offsetValidado);

        int total = await _tiradaRepository.ContarPorUsuarioAsync(usuarioId);

        var items = tiradas.Select(t => new HistorialTiradaDto
        {
            Id = t.Id,
            JuegoSlotId = t.JuegoSlotId,
            JuegoNombre = t.JuegoSlot?.Nombre ?? string.Empty,
            JuegoIcono = t.JuegoSlot?.Icono ?? string.Empty,
            Apuesta = t.Apuesta,
            PremioTotal = t.PremioTotal,
            PremioScatter = t.PremioScatter,
            FueGiroGratis = t.FueGiroGratis,
            GirosGratisGanados = t.GirosGratisGanados,
            WildsUsados = t.WildsUsados,
            ScattersEncontrados = t.ScattersEncontrados,
            FechaUtc = t.FechaUtc
        }).ToList();

        return new ResultadoPaginadoDto<HistorialTiradaDto>
        {
            Items = items,
            Total = total,
            Limite = limiteValidado,
            Offset = offsetValidado
        };
    }

    public async Task<ResultadoPaginadoDto<MovimientoSaldoDto>> ObtenerMovimientosAsync(
        Guid usuarioId,
        int limite = 20,
        int offset = 0)
    {
        int limiteValidado = Math.Clamp(limite, 1, MaxLimitePaginacion);
        int offsetValidado = Math.Max(0, offset);

        var movimientos = await _movimientoSaldoRepository.ObtenerPorUsuarioAsync(
            usuarioId,
            limiteValidado,
            offsetValidado);

        int total = await _movimientoSaldoRepository.ContarPorUsuarioAsync(usuarioId);

        var items = movimientos.Select(m => new MovimientoSaldoDto
        {
            Id = m.Id,
            TiradaId = m.TiradaId,
            Tipo = m.Tipo,
            Monto = m.Monto,
            SaldoAnterior = m.SaldoAnterior,
            SaldoPosterior = m.SaldoPosterior,
            Descripcion = m.Descripcion,
            FechaUtc = m.FechaUtc
        }).ToList();

        return new ResultadoPaginadoDto<MovimientoSaldoDto>
        {
            Items = items,
            Total = total,
            Limite = limiteValidado,
            Offset = offsetValidado
        };
    }
}
