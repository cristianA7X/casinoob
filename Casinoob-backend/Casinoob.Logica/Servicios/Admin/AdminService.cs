using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Modelos;
using Casinoob.Logica.DTOs.Admin;
using Casinoob.Logica.DTOs.Comun;
using Casinoob.Logica.Excepciones;

namespace Casinoob.Logica.Servicios.Admin;

public class AdminService : IAdminService
{
    private const string RolPorDefecto = "Jugador";
    private const string TipoMovimientoAjusteAdmin = "AjusteAdmin";
    private const int MaxLimitePaginacion = 100;
    private const int MinLongitudMotivo = 3;
    private const int MaxLongitudMotivo = 200;

    private readonly IUnitOfWork _unitOfWork;
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IMovimientoSaldoRepository _movimientoSaldoRepository;
    private readonly IRefreshTokenRepository _refreshTokenRepository;

    public AdminService(
        IUnitOfWork unitOfWork,
        IUsuarioRepository usuarioRepository,
        IMovimientoSaldoRepository movimientoSaldoRepository,
        IRefreshTokenRepository refreshTokenRepository)
    {
        _unitOfWork = unitOfWork;
        _usuarioRepository = usuarioRepository;
        _movimientoSaldoRepository = movimientoSaldoRepository;
        _refreshTokenRepository = refreshTokenRepository;
    }

    public async Task<ResultadoPaginadoDto<UsuarioAdminDto>> ListarUsuariosAsync(
        string? busqueda = null,
        int limite = 20,
        int offset = 0)
    {
        int limiteValidado = Math.Clamp(limite, 1, MaxLimitePaginacion);
        int offsetValidado = Math.Max(0, offset);
        string? busquedaLimpia = string.IsNullOrWhiteSpace(busqueda) ? null : busqueda.Trim();

        var usuarios = await _usuarioRepository.ListarAsync(
            busquedaLimpia,
            limiteValidado,
            offsetValidado);

        int total = await _usuarioRepository.ContarAsync(busquedaLimpia);

        var items = usuarios.Select(MapearUsuarioAdmin).ToList();

        return new ResultadoPaginadoDto<UsuarioAdminDto>
        {
            Items = items,
            Total = total,
            Limite = limiteValidado,
            Offset = offsetValidado
        };
    }

    public async Task<AjusteFichasResponseDto> AjustarFichasAsync(
        Guid usuarioId,
        AjustarFichasRequestDto request)
    {
        ArgumentNullException.ThrowIfNull(request);

        decimal montoRedondeado = Math.Round(request.Monto, 2, MidpointRounding.AwayFromZero);
        if (montoRedondeado == 0m)
        {
            throw new ReglaNegocioException("El monto del ajuste debe ser distinto de cero.");
        }

        string motivoLimpio = request.Motivo?.Trim() ?? string.Empty;
        if (motivoLimpio.Length < MinLongitudMotivo || motivoLimpio.Length > MaxLongitudMotivo)
        {
            throw new ReglaNegocioException(
                $"El motivo debe tener entre {MinLongitudMotivo} y {MaxLongitudMotivo} caracteres.");
        }

        await _unitOfWork.BeginTransactionAsync();

        try
        {
            var usuario = await _usuarioRepository.ObtenerPorIdConBloqueoAsync(usuarioId);
            if (usuario is null)
            {
                throw new RecursoNoEncontradoException("Usuario no encontrado.");
            }

            decimal saldoAnterior = usuario.Saldo;
            decimal saldoActual = Math.Round(
                saldoAnterior + montoRedondeado,
                2,
                MidpointRounding.AwayFromZero);

            if (saldoActual < 0m)
            {
                throw new ReglaNegocioException(
                    $"El ajuste dejaría el saldo en negativo (saldo actual: {saldoAnterior:0.00}).");
            }

            DateTime ahoraUtc = DateTime.UtcNow;
            string descripcion = $"Ajuste admin: {motivoLimpio}";

            usuario.Saldo = saldoActual;

            var movimiento = new MovimientosSaldo
            {
                Id = Guid.NewGuid(),
                UsuarioId = usuario.Id,
                TiradaId = null,
                Tipo = TipoMovimientoAjusteAdmin,
                Monto = montoRedondeado,
                SaldoAnterior = saldoAnterior,
                SaldoPosterior = saldoActual,
                Descripcion = descripcion,
                FechaUtc = ahoraUtc
            };

            await _movimientoSaldoRepository.CrearAsync(movimiento);
            await _unitOfWork.SaveChangesAsync();
            await _unitOfWork.CommitAsync();

            return new AjusteFichasResponseDto
            {
                UsuarioId = usuario.Id,
                NombreUsuario = usuario.NombreUsuario,
                MovimientoId = movimiento.Id,
                Monto = montoRedondeado,
                SaldoAnterior = saldoAnterior,
                SaldoActual = saldoActual,
                Descripcion = descripcion,
                FechaUtc = ahoraUtc
            };
        }
        catch
        {
            await _unitOfWork.RollbackAsync();
            throw;
        }
    }

    public async Task<UsuarioAdminDto> CambiarEstadoUsuarioAsync(
        Guid usuarioId,
        Guid adminId,
        CambiarEstadoUsuarioRequestDto request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (usuarioId == adminId && !request.Activo)
        {
            throw new ReglaNegocioException("No podés desactivar tu propia cuenta de administrador.");
        }

        await _unitOfWork.BeginTransactionAsync();

        try
        {
            var usuario = await _usuarioRepository.ObtenerPorIdConBloqueoAsync(usuarioId);
            if (usuario is null)
            {
                throw new RecursoNoEncontradoException("Usuario no encontrado.");
            }

            usuario.Activo = request.Activo;

            if (!request.Activo)
            {
                await _refreshTokenRepository.RevocarTodosPorUsuarioAsync(
                    usuario.Id,
                    DateTime.UtcNow);
            }

            await _unitOfWork.SaveChangesAsync();
            await _unitOfWork.CommitAsync();

            return MapearUsuarioAdmin(usuario);
        }
        catch
        {
            await _unitOfWork.RollbackAsync();
            throw;
        }
    }

    private static UsuarioAdminDto MapearUsuarioAdmin(Usuarios usuario)
    {
        return new UsuarioAdminDto
        {
            Id = usuario.Id,
            Email = usuario.Email,
            NombreUsuario = usuario.NombreUsuario,
            Rol = string.IsNullOrWhiteSpace(usuario.Rol) ? RolPorDefecto : usuario.Rol,
            Saldo = usuario.Saldo,
            Activo = usuario.Activo,
            UltimoBonoUtc = usuario.UltimoBonoUtc,
            CreadoEnUtc = usuario.CreadoEnUtc
        };
    }
}
