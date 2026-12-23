using System.Text.Json;
using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Scaffold.Modelos;
using Casinoob.Logica.DTOs.Juegos;
using Casinoob.Logica.Excepciones;
using Casinoob.Logica.SlotEngine;
using Casinoob.Logica.SlotEngine.Modelos;

namespace Casinoob.Logica.Servicios.Slots;

public class SlotService : ISlotService
{
    private const string TipoMovimientoApuesta = "Apuesta";
    private const string TipoMovimientoPremio = "Premio";

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly IUnitOfWork _unitOfWork;
    private readonly IUsuarioRepository _usuarioRepository;
    private readonly IJuegoSlotRepository _juegoSlotRepository;
    private readonly ITiradaRepository _tiradaRepository;
    private readonly IMovimientoSaldoRepository _movimientoSaldoRepository;
    private readonly IGirosGratisRepository _girosGratisRepository;
    private readonly ISlotEngine _slotEngine;

    public SlotService(
        IUnitOfWork unitOfWork,
        IUsuarioRepository usuarioRepository,
        IJuegoSlotRepository juegoSlotRepository,
        ITiradaRepository tiradaRepository,
        IMovimientoSaldoRepository movimientoSaldoRepository,
        IGirosGratisRepository girosGratisRepository,
        ISlotEngine slotEngine)
    {
        _unitOfWork = unitOfWork;
        _usuarioRepository = usuarioRepository;
        _juegoSlotRepository = juegoSlotRepository;
        _tiradaRepository = tiradaRepository;
        _movimientoSaldoRepository = movimientoSaldoRepository;
        _girosGratisRepository = girosGratisRepository;
        _slotEngine = slotEngine;
    }

    public async Task<List<JuegoSlotResumenDto>> ListarJuegosAsync(Guid? usuarioId = null)
    {
        var juegos = await _juegoSlotRepository.ObtenerActivosAsync();

        Dictionary<string, UsuarioGirosGratis> girosPorJuego = new(StringComparer.OrdinalIgnoreCase);

        if (usuarioId.HasValue)
        {
            var girosUsuario = await _girosGratisRepository.ObtenerPorUsuarioAsync(usuarioId.Value);
            foreach (var giro in girosUsuario)
            {
                girosPorJuego[giro.JuegoSlotId] = giro;
            }
        }

        return juegos.Select(juego =>
        {
            girosPorJuego.TryGetValue(juego.Id, out var giro);
            int restantes = giro?.CantidadRestante ?? 0;

            return new JuegoSlotResumenDto
            {
                Id = juego.Id,
                Nombre = juego.Nombre,
                Descripcion = juego.Descripcion,
                Icono = juego.Icono,
                ColorAcento = juego.ColorAcento,
                Reels = juego.Reels,
                Rows = juego.Rows,
                ApuestaMin = juego.ApuestaMin,
                ApuestaMax = juego.ApuestaMax,
                PasoApuesta = juego.PasoApuesta,
                GirosGratisRestantes = restantes,
                ApuestaBase = restantes > 0 ? giro!.ApuestaBase : 0.00m
            };
        }).ToList();
    }

    public async Task<JuegoSlotDetalleDto> ObtenerJuegoPorIdAsync(string juegoId, Guid? usuarioId = null)
    {
        if (string.IsNullOrWhiteSpace(juegoId))
        {
            throw new RecursoNoEncontradoException("El identificador del juego es obligatorio.");
        }

        string idNormalizado = juegoId.Trim().ToLowerInvariant();
        var juego = await _juegoSlotRepository.ObtenerPorIdConSimbolosAsync(idNormalizado);

        if (juego is null || !juego.Activo)
        {
            throw new RecursoNoEncontradoException($"No se encontró la máquina '{juegoId}'.");
        }

        int restantes = 0;
        decimal apuestaBase = 0.00m;

        if (usuarioId.HasValue)
        {
            var giros = await _girosGratisRepository.ObtenerAsync(usuarioId.Value, juego.Id);
            if (giros is not null && giros.CantidadRestante > 0)
            {
                restantes = giros.CantidadRestante;
                apuestaBase = giros.ApuestaBase;
            }
        }

        var simbolos = juego.Simbolos
            .OrderBy(s => s.EsWild || s.EsScatter)
            .ThenBy(s => s.EsScatter)
            .ThenBy(s => s.Valor)
            .ThenBy(s => s.Codigo)
            .Select(s => new SimboloDto
            {
                Id = s.Id,
                Codigo = s.Codigo,
                Icono = s.Icono,
                Valor = s.Valor,
                Color = s.Color,
                EsWild = s.EsWild,
                EsScatter = s.EsScatter
            })
            .ToList();

        return new JuegoSlotDetalleDto
        {
            Id = juego.Id,
            Nombre = juego.Nombre,
            Descripcion = juego.Descripcion,
            Icono = juego.Icono,
            ColorAcento = juego.ColorAcento,
            Reels = juego.Reels,
            Rows = juego.Rows,
            ApuestaMin = juego.ApuestaMin,
            ApuestaMax = juego.ApuestaMax,
            PasoApuesta = juego.PasoApuesta,
            GirosGratisRestantes = restantes,
            ApuestaBase = apuestaBase,
            Simbolos = simbolos
        };
    }

    public async Task<GirarResponseDto> GirarAsync(
        Guid usuarioId,
        string juegoId,
        GirarRequestDto request)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (string.IsNullOrWhiteSpace(juegoId))
        {
            throw new RecursoNoEncontradoException("El identificador del juego es obligatorio.");
        }

        string idNormalizado = juegoId.Trim().ToLowerInvariant();
        var juego = await _juegoSlotRepository.ObtenerPorIdConSimbolosAsync(idNormalizado);

        if (juego is null || !juego.Activo)
        {
            throw new RecursoNoEncontradoException($"No se encontró la máquina '{juegoId}' o no se encuentra activa.");
        }

        if (juego.Simbolos.Count == 0)
        {
            throw new ReglaNegocioException($"La máquina '{juego.Nombre}' no tiene símbolos configurados.");
        }

        var simbolosMotor = juego.Simbolos.Select(s => new SimboloMotor
        {
            Codigo = s.Codigo,
            Icono = s.Icono,
            Valor = s.Valor,
            Probabilidad = s.Probabilidad,
            Color = s.Color,
            EsWild = s.EsWild,
            EsScatter = s.EsScatter
        }).ToList();

        var simbolosPorCodigo = juego.Simbolos.ToDictionary(
            s => s.Codigo,
            StringComparer.OrdinalIgnoreCase);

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

            var girosGratis = await _girosGratisRepository.ObtenerAsync(usuarioId, juego.Id);
            bool esGiroGratis = girosGratis is not null && girosGratis.CantidadRestante > 0;

            decimal apuestaEfectiva;

            if (esGiroGratis)
            {
                apuestaEfectiva = girosGratis!.ApuestaBase > 0
                    ? girosGratis.ApuestaBase
                    : juego.ApuestaMin;
            }
            else
            {
                ValidarRangoYPasoApuesta(request.Apuesta, juego);

                if (usuario.Saldo < request.Apuesta)
                {
                    throw new SaldoInsuficienteException("Saldo insuficiente para realizar la apuesta.");
                }

                apuestaEfectiva = request.Apuesta;
            }

            // Ejecución del motor de juego
            var lineas = _slotEngine.GenerarLineasPago(juego.Reels, juego.Rows);
            var grillaMotor = _slotEngine.GenerarGrillaTirada(
                simbolosMotor,
                juego.Reels,
                juego.Rows,
                lineas,
                juego.WinRate);

            var resultadoMotor = _slotEngine.EvaluarTirada(
                grillaMotor,
                lineas,
                simbolosMotor,
                apuestaEfectiva,
                esGiroGratis);

            var grillaDto = MapearGrillaDto(resultadoMotor.Grilla, simbolosPorCodigo);

            DateTime ahoraUtc = DateTime.UtcNow;
            decimal saldoAnterior = usuario.Saldo;
            decimal saldoActual = saldoAnterior;
            decimal premioTotal = Math.Round(resultadoMotor.PremioTotal, 2, MidpointRounding.AwayFromZero);
            decimal premioScatter = Math.Round(resultadoMotor.PremioScatter, 2, MidpointRounding.AwayFromZero);
            decimal apuestaRegistrada = esGiroGratis ? 0.00m : apuestaEfectiva;

            var tirada = new Tiradas
            {
                Id = Guid.NewGuid(),
                UsuarioId = usuario.Id,
                JuegoSlotId = juego.Id,
                Apuesta = apuestaRegistrada,
                PremioTotal = premioTotal,
                PremioScatter = premioScatter,
                FueGiroGratis = esGiroGratis,
                ScattersEncontrados = resultadoMotor.ScattersEncontrados,
                WildsUsados = resultadoMotor.WildsUsados,
                GirosGratisGanados = resultadoMotor.GirosGratisGanados,
                GrillaJson = JsonSerializer.Serialize(grillaDto, JsonOptions),
                LineasGanadorasJson = JsonSerializer.Serialize(resultadoMotor.LineasGanadoras, JsonOptions),
                FechaUtc = ahoraUtc
            };

            await _tiradaRepository.CrearAsync(tirada);

            // Libro contable: movimiento de Apuesta (negativo para cumplir ck_movimientos_cuadre)
            if (!esGiroGratis)
            {
                decimal saldoPostApuesta = Math.Round(
                    saldoActual - apuestaEfectiva,
                    2,
                    MidpointRounding.AwayFromZero);

                var movimientoApuesta = new MovimientosSaldo
                {
                    Id = Guid.NewGuid(),
                    UsuarioId = usuario.Id,
                    TiradaId = tirada.Id,
                    Tirada = tirada,
                    Tipo = TipoMovimientoApuesta,
                    Monto = -apuestaEfectiva,
                    SaldoAnterior = saldoActual,
                    SaldoPosterior = saldoPostApuesta,
                    Descripcion = $"Apuesta en {juego.Nombre}",
                    FechaUtc = ahoraUtc
                };

                await _movimientoSaldoRepository.CrearAsync(movimientoApuesta);
                saldoActual = saldoPostApuesta;
            }

            // Libro contable: movimiento de Premio (1 ms después para ordenar siempre arriba de Apuesta)
            if (premioTotal > 0)
            {
                decimal saldoPostPremio = Math.Round(
                    saldoActual + premioTotal,
                    2,
                    MidpointRounding.AwayFromZero);

                var movimientoPremio = new MovimientosSaldo
                {
                    Id = Guid.NewGuid(),
                    UsuarioId = usuario.Id,
                    TiradaId = tirada.Id,
                    Tirada = tirada,
                    Tipo = TipoMovimientoPremio,
                    Monto = premioTotal,
                    SaldoAnterior = saldoActual,
                    SaldoPosterior = saldoPostPremio,
                    Descripcion = esGiroGratis
                        ? $"Premio en giro gratis de {juego.Nombre}"
                        : $"Premio en {juego.Nombre}",
                    FechaUtc = esGiroGratis ? ahoraUtc : ahoraUtc.AddMilliseconds(1)
                };

                await _movimientoSaldoRepository.CrearAsync(movimientoPremio);
                saldoActual = saldoPostPremio;
            }

            usuario.Saldo = saldoActual;

            // Actualización de giros gratis pendientes
            int girosRestantes = girosGratis?.CantidadRestante ?? 0;
            if (esGiroGratis)
            {
                girosRestantes--;
            }

            if (resultadoMotor.GirosGratisGanados > 0)
            {
                girosRestantes += resultadoMotor.GirosGratisGanados;
            }

            decimal nuevaApuestaBase = girosRestantes > 0 ? apuestaEfectiva : 0.00m;

            if (girosGratis is null && girosRestantes > 0)
            {
                var nuevoGiroGratis = new UsuarioGirosGratis
                {
                    UsuarioId = usuario.Id,
                    JuegoSlotId = juego.Id,
                    CantidadRestante = girosRestantes,
                    ApuestaBase = nuevaApuestaBase,
                    ActualizadoEnUtc = ahoraUtc
                };

                await _girosGratisRepository.CrearAsync(nuevoGiroGratis);
            }
            else if (girosGratis is not null && (esGiroGratis || resultadoMotor.GirosGratisGanados > 0))
            {
                girosGratis.CantidadRestante = girosRestantes;
                girosGratis.ApuestaBase = nuevaApuestaBase;
                girosGratis.ActualizadoEnUtc = ahoraUtc;

                await _girosGratisRepository.ActualizarAsync(girosGratis);
            }

            await _unitOfWork.SaveChangesAsync();
            await _unitOfWork.CommitAsync();

            return new GirarResponseDto
            {
                TiradaId = tirada.Id,
                JuegoSlotId = juego.Id,
                Grilla = grillaDto,
                LineasGanadoras = resultadoMotor.LineasGanadoras,
                Apuesta = apuestaRegistrada,
                PremioTotal = premioTotal,
                PremioScatter = premioScatter,
                FueGiroGratis = esGiroGratis,
                ScattersEncontrados = resultadoMotor.ScattersEncontrados,
                WildsUsados = resultadoMotor.WildsUsados,
                GirosGratisGanados = resultadoMotor.GirosGratisGanados,
                GirosGratisRestantes = girosRestantes,
                ApuestaBase = nuevaApuestaBase,
                SaldoAnterior = saldoAnterior,
                SaldoActual = saldoActual,
                FechaUtc = ahoraUtc
            };
        }
        catch
        {
            await _unitOfWork.RollbackAsync();
            throw;
        }
    }

    private static void ValidarRangoYPasoApuesta(decimal apuesta, JuegosSlot juego)
    {
        if (apuesta < juego.ApuestaMin || apuesta > juego.ApuestaMax)
        {
            throw new ReglaNegocioException(
                $"La apuesta debe estar entre {juego.ApuestaMin:0.00} y {juego.ApuestaMax:0.00}.");
        }

        decimal diferencia = apuesta - juego.ApuestaMin;
        if (diferencia % juego.PasoApuesta != 0)
        {
            throw new ReglaNegocioException(
                $"La apuesta debe avanzar en pasos de {juego.PasoApuesta:0.00} a partir de {juego.ApuestaMin:0.00}.");
        }
    }

    private static List<List<SimboloDto>> MapearGrillaDto(
        List<List<SimboloMotor>> grillaMotor,
        Dictionary<string, Simbolos> simbolosPorCodigo)
    {
        return grillaMotor.Select(fila => fila.Select(s =>
        {
            simbolosPorCodigo.TryGetValue(s.Codigo, out var entidad);

            return new SimboloDto
            {
                Id = entidad?.Id ?? Guid.Empty,
                Codigo = s.Codigo,
                Icono = s.Icono,
                Valor = s.Valor,
                Color = s.Color,
                EsWild = s.EsWild,
                EsScatter = s.EsScatter
            };
        }).ToList()).ToList();
    }
}
