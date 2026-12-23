using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Datos.Scaffold.Modelos;
using Casinoob.Logica.DTOs.Auth;
using Casinoob.Logica.Excepciones;
using Casinoob.Logica.Seguridad;
using Microsoft.EntityFrameworkCore;

namespace Casinoob.Logica.Servicios.Auth;

public class AuthService : IAuthService
{
    private const decimal BonoInicialRegistro = 100.00m;
    private const string TipoMovimientoBonoInicial = "BonoInicial";
    private const string RolJugador = "Jugador";

    private readonly CasinoobContext _context;
    private readonly IPasswordHasher _passwordHasher;
    private readonly IJwtProvider _jwtProvider;

    public AuthService(
        CasinoobContext context,
        IPasswordHasher passwordHasher,
        IJwtProvider jwtProvider)
    {
        _context = context;
        _passwordHasher = passwordHasher;
        _jwtProvider = jwtProvider;
    }

    public async Task<AuthResponseDto> RegistrarAsync(
        RegisterRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        string emailNormalizado = request.Email.Trim().ToLowerInvariant();
        string nombreUsuarioLimpio = request.NombreUsuario.Trim();
        string nombreUsuarioLower = nombreUsuarioLimpio.ToLowerInvariant();

        bool existeEmail = await _context.Usuarios
            .AnyAsync(u => u.Email.ToLower() == emailNormalizado, cancellationToken);

        if (existeEmail)
        {
            throw new ConflictoException("Ya existe una cuenta registrada con ese email.");
        }

        bool existeNombreUsuario = await _context.Usuarios
            .AnyAsync(u => u.NombreUsuario.ToLower() == nombreUsuarioLower, cancellationToken);

        if (existeNombreUsuario)
        {
            throw new ConflictoException("El nombre de usuario ya está en uso.");
        }

        DateTime ahoraUtc = DateTime.UtcNow;

        var usuario = new Usuarios
        {
            Id = Guid.NewGuid(),
            Email = emailNormalizado,
            NombreUsuario = nombreUsuarioLimpio,
            PasswordHash = _passwordHasher.Hash(request.Password),
            Rol = RolJugador,
            Saldo = BonoInicialRegistro,
            UltimoBonoUtc = null,
            Activo = true,
            CreadoEnUtc = ahoraUtc
        };

        var movimientoInicial = new MovimientosSaldo
        {
            Id = Guid.NewGuid(),
            UsuarioId = usuario.Id,
            TiradaId = null,
            Tipo = TipoMovimientoBonoInicial,
            Monto = BonoInicialRegistro,
            SaldoAnterior = 0.00m,
            SaldoPosterior = BonoInicialRegistro,
            Descripcion = "Bono inicial de bienvenida por registro",
            FechaUtc = ahoraUtc
        };

        var (accessToken, expiraEnUtc) = _jwtProvider.GenerarAccessToken(usuario);
        string refreshTokenPlano = _jwtProvider.GenerarRefreshToken();

        var refreshToken = new RefreshTokens
        {
            Id = Guid.NewGuid(),
            UsuarioId = usuario.Id,
            TokenHash = _jwtProvider.HashearToken(refreshTokenPlano),
            ExpiraEnUtc = _jwtProvider.ObtenerExpiracionRefreshTokenUtc(),
            RevocadoEnUtc = null,
            CreadoEnUtc = ahoraUtc
        };

        _context.Usuarios.Add(usuario);
        _context.MovimientosSaldo.Add(movimientoInicial);
        _context.RefreshTokens.Add(refreshToken);

        await _context.SaveChangesAsync(cancellationToken);

        return MapearRespuestaAuth(usuario, accessToken, refreshTokenPlano, expiraEnUtc);
    }

    public async Task<AuthResponseDto> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        string emailNormalizado = request.Email.Trim().ToLowerInvariant();

        var usuario = await _context.Usuarios
            .FirstOrDefaultAsync(u => u.Email.ToLower() == emailNormalizado, cancellationToken);

        if (usuario is null || !_passwordHasher.Verify(request.Password, usuario.PasswordHash))
        {
            throw new NoAutorizadoException("Credenciales inválidas.");
        }

        if (!usuario.Activo)
        {
            throw new NoAutorizadoException("La cuenta se encuentra desactivada.");
        }

        DateTime ahoraUtc = DateTime.UtcNow;
        var (accessToken, expiraEnUtc) = _jwtProvider.GenerarAccessToken(usuario);
        string refreshTokenPlano = _jwtProvider.GenerarRefreshToken();

        var refreshToken = new RefreshTokens
        {
            Id = Guid.NewGuid(),
            UsuarioId = usuario.Id,
            TokenHash = _jwtProvider.HashearToken(refreshTokenPlano),
            ExpiraEnUtc = _jwtProvider.ObtenerExpiracionRefreshTokenUtc(),
            RevocadoEnUtc = null,
            CreadoEnUtc = ahoraUtc
        };

        _context.RefreshTokens.Add(refreshToken);
        await _context.SaveChangesAsync(cancellationToken);

        return MapearRespuestaAuth(usuario, accessToken, refreshTokenPlano, expiraEnUtc);
    }

    public async Task<AuthResponseDto> RefrescarTokenAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        string tokenHash = _jwtProvider.HashearToken(request.RefreshToken);

        var tokenGuardado = await _context.RefreshTokens
            .Include(rt => rt.Usuario)
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, cancellationToken);

        if (tokenGuardado is null)
        {
            throw new NoAutorizadoException("El refresh token no es válido.");
        }

        if (tokenGuardado.RevocadoEnUtc is not null)
        {
            throw new NoAutorizadoException("El refresh token fue revocado.");
        }

        DateTime ahoraUtc = DateTime.UtcNow;

        if (tokenGuardado.ExpiraEnUtc <= ahoraUtc)
        {
            throw new NoAutorizadoException("El refresh token ha expirado.");
        }

        if (!tokenGuardado.Usuario.Activo)
        {
            throw new NoAutorizadoException("La cuenta se encuentra desactivada.");
        }

        // Rotación de refresh token: revoca el anterior y emite uno nuevo en la misma transacción
        tokenGuardado.RevocadoEnUtc = ahoraUtc;

        var (accessToken, expiraEnUtc) = _jwtProvider.GenerarAccessToken(tokenGuardado.Usuario);
        string nuevoRefreshTokenPlano = _jwtProvider.GenerarRefreshToken();

        var nuevoRefreshToken = new RefreshTokens
        {
            Id = Guid.NewGuid(),
            UsuarioId = tokenGuardado.UsuarioId,
            TokenHash = _jwtProvider.HashearToken(nuevoRefreshTokenPlano),
            ExpiraEnUtc = _jwtProvider.ObtenerExpiracionRefreshTokenUtc(),
            RevocadoEnUtc = null,
            CreadoEnUtc = ahoraUtc
        };

        _context.RefreshTokens.Add(nuevoRefreshToken);
        await _context.SaveChangesAsync(cancellationToken);

        return MapearRespuestaAuth(
            tokenGuardado.Usuario,
            accessToken,
            nuevoRefreshTokenPlano,
            expiraEnUtc);
    }

    public async Task LogoutAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        string tokenHash = _jwtProvider.HashearToken(request.RefreshToken);

        var tokenGuardado = await _context.RefreshTokens
            .FirstOrDefaultAsync(rt => rt.TokenHash == tokenHash, cancellationToken);

        if (tokenGuardado is null || tokenGuardado.RevocadoEnUtc is not null)
        {
            return;
        }

        tokenGuardado.RevocadoEnUtc = DateTime.UtcNow;
        await _context.SaveChangesAsync(cancellationToken);
    }

    private static AuthResponseDto MapearRespuestaAuth(
        Usuarios usuario,
        string accessToken,
        string refreshToken,
        DateTime expiraEnUtc)
    {
        return new AuthResponseDto
        {
            AccessToken = accessToken,
            RefreshToken = refreshToken,
            ExpiraEnUtc = expiraEnUtc,
            Usuario = new UsuarioAuthDto
            {
                Id = usuario.Id,
                Email = usuario.Email,
                NombreUsuario = usuario.NombreUsuario,
                Rol = string.IsNullOrWhiteSpace(usuario.Rol) ? RolJugador : usuario.Rol,
                Saldo = usuario.Saldo,
                UltimoBonoUtc = usuario.UltimoBonoUtc
            }
        };
    }
}
