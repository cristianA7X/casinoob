using System.Text.Json;
using Casinoob.Logica.Excepciones;
using Microsoft.AspNetCore.Mvc;

namespace Casinoob.Presentacion.Middlewares;

public class ExceptionHandlingMiddleware
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase
    };

    private readonly RequestDelegate _next;
    private readonly ILogger<ExceptionHandlingMiddleware> _logger;
    private readonly IHostEnvironment _environment;

    public ExceptionHandlingMiddleware(
        RequestDelegate next,
        ILogger<ExceptionHandlingMiddleware> logger,
        IHostEnvironment environment)
    {
        _next = next;
        _logger = logger;
        _environment = environment;
    }

    public async Task InvokeAsync(HttpContext context)
    {
        try
        {
            await _next(context);
        }
        catch (Exception ex)
        {
            if (context.Response.HasStarted)
            {
                _logger.LogWarning(
                    ex,
                    "La respuesta HTTP ya había iniciado; no se pudo escribir ProblemDetails para {Path}.",
                    context.Request.Path);
                throw;
            }

            await ManejarExcepcionAsync(context, ex);
        }
    }

    private async Task ManejarExcepcionAsync(HttpContext context, Exception exception)
    {
        var (statusCode, title, errorCode, detail) = MapearExcepcion(exception);

        if (statusCode >= StatusCodes.Status500InternalServerError)
        {
            _logger.LogError(
                exception,
                "Error no controlado en {Method} {Path} (TraceId: {TraceId})",
                context.Request.Method,
                context.Request.Path,
                context.TraceIdentifier);
        }
        else
        {
            _logger.LogWarning(
                "Error controlado [{ErrorCode}] ({StatusCode}) en {Method} {Path}: {Detail}",
                errorCode,
                statusCode,
                context.Request.Method,
                context.Request.Path,
                detail);
        }

        var problemDetails = new ProblemDetails
        {
            Status = statusCode,
            Title = title,
            Detail = detail,
            Type = $"https://httpstatuses.com/{statusCode}",
            Instance = context.Request.Path
        };

        problemDetails.Extensions["code"] = errorCode;
        problemDetails.Extensions["traceId"] = context.TraceIdentifier;

        if (exception is BonoEnCooldownException bonoEx && bonoEx.ProximoBonoDisponibleUtc.HasValue)
        {
            problemDetails.Extensions["proximoBonoDisponibleUtc"] = bonoEx.ProximoBonoDisponibleUtc.Value;
        }

        context.Response.StatusCode = statusCode;
        context.Response.ContentType = "application/problem+json";

        string json = JsonSerializer.Serialize(problemDetails, JsonOptions);
        await context.Response.WriteAsync(json);
    }

    private (int StatusCode, string Title, string ErrorCode, string Detail) MapearExcepcion(Exception exception)
    {
        return exception switch
        {
            SaldoInsuficienteException ex => (
                StatusCodes.Status400BadRequest,
                "Saldo insuficiente",
                "SALDO_INSUFICIENTE",
                ex.Message),

            BonoEnCooldownException ex => (
                StatusCodes.Status409Conflict,
                "Bono en período de espera",
                "BONO_EN_COOLDOWN",
                ex.Message),

            RecursoNoEncontradoException or NoEncontradoException => (
                StatusCodes.Status404NotFound,
                "Recurso no encontrado",
                "RECURSO_NO_ENCONTRADO",
                exception.Message),

            ConflictoException ex => (
                StatusCodes.Status409Conflict,
                "Conflicto de negocio",
                "CONFLICTO",
                ex.Message),

            NoAutorizadoException ex => (
                StatusCodes.Status401Unauthorized,
                "No autorizado",
                "NO_AUTORIZADO",
                ex.Message),

            ReglaNegocioException ex => (
                StatusCodes.Status400BadRequest,
                "Error de regla de negocio",
                "REGLA_NEGOCIO",
                ex.Message),

            ArgumentException ex => (
                StatusCodes.Status400BadRequest,
                "Solicitud inválida",
                "SOLICITUD_INVALIDA",
                ex.Message),

            _ => (
                StatusCodes.Status500InternalServerError,
                "Error interno del servidor",
                "ERROR_INTERNO",
                _environment.IsDevelopment()
                    ? exception.Message
                    : "Ocurrió un error inesperado al procesar la solicitud.")
        };
    }
}
