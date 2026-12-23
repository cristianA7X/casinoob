using Casinoob.Datos.Scaffold.Modelos;

namespace Casinoob.Logica.Seguridad;

public interface IJwtProvider
{
    (string Token, DateTime ExpiraEnUtc) GenerarAccessToken(Usuarios usuario);
    string GenerarRefreshToken();
    string HashearToken(string token);
    DateTime ObtenerExpiracionRefreshTokenUtc();
}
