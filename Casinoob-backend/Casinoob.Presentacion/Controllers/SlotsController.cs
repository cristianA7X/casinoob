using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Casinoob.Logica.DTOs.Juegos;
using Casinoob.Logica.Excepciones;
using Casinoob.Logica.Servicios.Slots;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Casinoob.Presentacion.Controllers;

[ApiController]
[Route("api/slots")]
[Authorize]
public class SlotsController : ControllerBase
{
    private readonly ISlotService _slotService;

    public SlotsController(ISlotService slotService)
    {
        _slotService = slotService;
    }

    [HttpGet]
    [ProducesResponseType(typeof(List<JuegoSlotResumenDto>), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    public async Task<ActionResult<List<JuegoSlotResumenDto>>> ListarJuegos()
    {
        Guid usuarioId = ObtenerUsuarioId();
        var juegos = await _slotService.ListarJuegosAsync(usuarioId);
        return Ok(juegos);
    }

    [HttpGet("{juegoId}")]
    [ProducesResponseType(typeof(JuegoSlotDetalleDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<JuegoSlotDetalleDto>> ObtenerJuegoPorId(
        [FromRoute] string juegoId)
    {
        Guid usuarioId = ObtenerUsuarioId();
        var juego = await _slotService.ObtenerJuegoPorIdAsync(juegoId, usuarioId);
        return Ok(juego);
    }

    [HttpPost("{juegoId}/girar")]
    [ProducesResponseType(typeof(GirarResponseDto), StatusCodes.Status200OK)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status400BadRequest)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status401Unauthorized)]
    [ProducesResponseType(typeof(ProblemDetails), StatusCodes.Status404NotFound)]
    public async Task<ActionResult<GirarResponseDto>> Girar(
        [FromRoute] string juegoId,
        [FromBody] GirarRequestDto request)
    {
        Guid usuarioId = ObtenerUsuarioId();
        var resultado = await _slotService.GirarAsync(usuarioId, juegoId, request);
        return Ok(resultado);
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
