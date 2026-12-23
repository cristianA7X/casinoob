using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Casinoob.Logica.DTOs.Comun;
using Casinoob.Logica.DTOs.Usuario;
using Casinoob.Logica.Excepciones;
using Casinoob.Logica.Servicios.Usuario;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Casinoob.Presentacion.Controllers;

[ApiController]
[Route("api/usuario")]
[Authorize]
public class UsuarioController : ControllerBase
{
    private readonly IUsuarioService _usuarioService;

    public UsuarioController(IUsuarioService usuarioService)
    {
        _usuarioService = usuarioService;
    }

    [HttpGet("perfil")]
    [ProducesResponseType(typeof(PerfilUsuarioDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<PerfilUsuarioDto>> ObtenerPerfil()
    {
        Guid usuarioId = ObtenerUsuarioId();
        var perfil = await _usuarioService.ObtenerPerfilAsync(usuarioId);
        return Ok(perfil);
    }

    [HttpPost("bono")]
    [ProducesResponseType(typeof(BonoResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status409Conflict)]
    public async Task<ActionResult<BonoResponseDto>> ReclamarBono()
    {
        Guid usuarioId = ObtenerUsuarioId();
        var bono = await _usuarioService.ReclamarBonoAsync(usuarioId);
        return Ok(bono);
    }

    [HttpGet("historial")]
    [ProducesResponseType(typeof(ResultadoPaginadoDto<HistorialTiradaDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<ResultadoPaginadoDto<HistorialTiradaDto>>> ObtenerHistorial(
        [FromQuery] int limite = 20,
        [FromQuery] int offset = 0)
    {
        Guid usuarioId = ObtenerUsuarioId();
        var historial = await _usuarioService.ObtenerHistorialAsync(usuarioId, limite, offset);
        return Ok(historial);
    }

    [HttpGet("movimientos")]
    [ProducesResponseType(typeof(ResultadoPaginadoDto<MovimientoSaldoDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<ResultadoPaginadoDto<MovimientoSaldoDto>>> ObtenerMovimientos(
        [FromQuery] int limite = 20,
        [FromQuery] int offset = 0)
    {
        Guid usuarioId = ObtenerUsuarioId();
        var movimientos = await _usuarioService.ObtenerMovimientosAsync(usuarioId, limite, offset);
        return Ok(movimientos);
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
