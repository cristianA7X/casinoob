using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Casinoob.Logica.DTOs.Admin;
using Casinoob.Logica.DTOs.Comun;
using Casinoob.Logica.Excepciones;
using Casinoob.Logica.Servicios.Admin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Casinoob.Presentacion.Controllers;

[ApiController]
[Route("api/admin")]
[Authorize(Roles = "Admin")]
public class AdminController : ControllerBase
{
    private readonly IAdminService _adminService;

    public AdminController(IAdminService adminService)
    {
        _adminService = adminService;
    }

    [HttpGet("usuarios")]
    [ProducesResponseType(typeof(ResultadoPaginadoDto<UsuarioAdminDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    public async Task<ActionResult<ResultadoPaginadoDto<UsuarioAdminDto>>> ListarUsuarios(
        [FromQuery] string? busqueda = null,
        [FromQuery] int limite = 20,
        [FromQuery] int offset = 0)
    {
        var resultado = await _adminService.ListarUsuariosAsync(busqueda, limite, offset);
        return Ok(resultado);
    }

    [HttpPost("usuarios/{id:guid}/fichas")]
    [ProducesResponseType(typeof(AjusteFichasResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<AjusteFichasResponseDto>> AjustarFichas(
        [FromRoute] Guid id,
        [FromBody] AjustarFichasRequestDto request)
    {
        var ajuste = await _adminService.AjustarFichasAsync(id, request);
        return Ok(ajuste);
    }

    [HttpPatch("usuarios/{id:guid}/estado")]
    [ProducesResponseType(typeof(UsuarioAdminDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status403Forbidden)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<UsuarioAdminDto>> CambiarEstadoUsuario(
        [FromRoute] Guid id,
        [FromBody] CambiarEstadoUsuarioRequestDto request)
    {
        Guid adminId = ObtenerUsuarioId();
        var usuario = await _adminService.CambiarEstadoUsuarioAsync(id, adminId, request);
        return Ok(usuario);
    }

    private Guid ObtenerUsuarioId()
    {
        string? sub = User.FindFirstValue(JwtRegisteredClaimNames.Sub)
            ?? User.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(sub, out Guid usuarioId))
        {
            throw new NoAutorizadoException("Token inválido: no se pudo identificar al usuario.");
        }

        return usuarioId;
    }
}
