using System.Net;
using System.Net.Sockets;

namespace Casinoob.Presentacion.Configuracion;

public static class CorsExtensions
{
    public const string PolicyName = "ExpoCorsPolicy";

    public static IServiceCollection AddCasinoobCors(
        this IServiceCollection services,
        IConfiguration configuration,
        IHostEnvironment environment)
    {
        string[] allowedOrigins = configuration
            .GetSection("Cors:AllowedOrigins")
            .Get<string[]>()
            ?.Where(origin => !string.IsNullOrWhiteSpace(origin))
            .Select(origin => origin.Trim().TrimEnd('/'))
            .ToArray()
            ?? [];

        services.AddCors(options =>
        {
            options.AddPolicy(PolicyName, policy =>
            {
                policy
                    .AllowAnyMethod()
                    .AllowAnyHeader();

                if (environment.IsDevelopment())
                {
                    policy.SetIsOriginAllowed(origin =>
                        EsOrigenConfigurado(origin, allowedOrigins)
                        || EsOrigenLocalDesarrollo(origin));
                }
                else if (allowedOrigins.Length > 0)
                {
                    policy.WithOrigins(allowedOrigins);
                }
            });
        });

        return services;
    }

    private static bool EsOrigenConfigurado(string origin, string[] allowedOrigins)
    {
        if (allowedOrigins.Length == 0)
        {
            return false;
        }

        string normalizado = origin.Trim().TrimEnd('/');
        return allowedOrigins.Contains(normalizado, StringComparer.OrdinalIgnoreCase);
    }

    private static bool EsOrigenLocalDesarrollo(string origin)
    {
        if (!Uri.TryCreate(origin, UriKind.Absolute, out Uri? uri))
        {
            return false;
        }

        bool esquemaValido = uri.Scheme.Equals(Uri.UriSchemeHttp, StringComparison.OrdinalIgnoreCase)
            || uri.Scheme.Equals(Uri.UriSchemeHttps, StringComparison.OrdinalIgnoreCase)
            || uri.Scheme.Equals("exp", StringComparison.OrdinalIgnoreCase);

        if (!esquemaValido)
        {
            return false;
        }

        string host = uri.Host;

        if (host.Equals("localhost", StringComparison.OrdinalIgnoreCase)
            || host.EndsWith(".local", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        if (!IPAddress.TryParse(host, out IPAddress? ip))
        {
            return false;
        }

        if (IPAddress.IsLoopback(ip))
        {
            return true;
        }

        if (ip.AddressFamily == AddressFamily.InterNetwork)
        {
            byte[] bytes = ip.GetAddressBytes();
            return bytes[0] == 10
                || (bytes[0] == 172 && bytes[1] >= 16 && bytes[1] <= 31)
                || (bytes[0] == 192 && bytes[1] == 168);
        }

        return false;
    }
}
