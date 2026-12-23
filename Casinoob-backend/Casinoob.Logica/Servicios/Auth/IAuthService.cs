using Casinoob.Logica.DTOs.Auth;

namespace Casinoob.Logica.Servicios.Auth;

public interface IAuthService
{
    Task<AuthResponseDto> RegistrarAsync(
        RegisterRequestDto request,
        CancellationToken cancellationToken = default);

    Task<AuthResponseDto> LoginAsync(
        LoginRequestDto request,
        CancellationToken cancellationToken = default);

    Task<AuthResponseDto> RefrescarTokenAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default);

    Task LogoutAsync(
        RefreshTokenRequestDto request,
        CancellationToken cancellationToken = default);
}
