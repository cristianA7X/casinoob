using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Casinoob.Datos.Scaffold.Modelos;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Casinoob.Logica.Seguridad;

public class JwtProvider : IJwtProvider
{
    private readonly JwtSettings _settings;

    public JwtProvider(IOptions<JwtSettings> options)
    {
        _settings = options.Value;
    }

    public (string Token, DateTime ExpiraEnUtc) GenerarAccessToken(Usuarios usuario)
    {
        ArgumentNullException.ThrowIfNull(usuario);

        if (string.IsNullOrWhiteSpace(_settings.Key) ||
            Encoding.UTF8.GetByteCount(_settings.Key) < 32)
        {
            throw new InvalidOperationException(
                "La clave secreta de JWT (Jwt:Key) debe tener al menos 32 bytes.");
        }

        DateTime ahoraUtc = DateTime.UtcNow;
        DateTime expiraEnUtc = ahoraUtc.AddMinutes(_settings.AccessTokenMinutes);
        string rol = string.IsNullOrWhiteSpace(usuario.Rol) ? "Jugador" : usuario.Rol;

        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, usuario.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, usuario.Email),
            new(JwtRegisteredClaimNames.UniqueName, usuario.NombreUsuario),
            new("role", rol),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_settings.Key));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var tokenDescriptor = new JwtSecurityToken(
            issuer: _settings.Issuer,
            audience: _settings.Audience,
            claims: claims,
            notBefore: ahoraUtc,
            expires: expiraEnUtc,
            signingCredentials: credentials);

        string token = new JwtSecurityTokenHandler().WriteToken(tokenDescriptor);
        return (token, expiraEnUtc);
    }

    public string GenerarRefreshToken()
    {
        byte[] randomBytes = RandomNumberGenerator.GetBytes(64);
        return Convert.ToBase64String(randomBytes);
    }

    public string HashearToken(string token)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(token);

        byte[] bytes = Encoding.UTF8.GetBytes(token);
        byte[] hash = SHA256.HashData(bytes);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }

    public DateTime ObtenerExpiracionRefreshTokenUtc()
    {
        return DateTime.UtcNow.AddDays(_settings.RefreshTokenDays);
    }
}
