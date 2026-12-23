using System.Text;
using Casinoob.Datos.Interfaces;
using Casinoob.Datos.Repositorios;
using Casinoob.Datos.Scaffold.Contexto;
using Casinoob.Logica.Seguridad;
using Casinoob.Logica.Servicios.Admin;
using Casinoob.Logica.Servicios.Auth;
using Casinoob.Logica.Servicios.Slots;
using Casinoob.Logica.Servicios.Usuario;
using Casinoob.Logica.SlotEngine;
using Casinoob.Presentacion.Configuracion;
using Casinoob.Presentacion.Middlewares;
using Casinoob.Presentacion.OpenApi;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

// Configuración de la Base de Datos leyendo desde appsettings.json / User Secrets
var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (string.IsNullOrWhiteSpace(connectionString))
{
    throw new InvalidOperationException("No se encontró o está vacía la connection string 'DefaultConnection'.");
}

builder.Services.AddDbContext<CasinoobContext>(options =>
    options.UseNpgsql(connectionString));

// Inyección de Repositorios y Unit of Work
builder.Services.AddScoped<IUnitOfWork, UnitOfWork>();
builder.Services.AddScoped<IUsuarioRepository, UsuarioRepository>();
builder.Services.AddScoped<IJuegoSlotRepository, JuegoSlotRepository>();
builder.Services.AddScoped<ITiradaRepository, TiradaRepository>();
builder.Services.AddScoped<IMovimientoSaldoRepository, MovimientoSaldoRepository>();
builder.Services.AddScoped<IGirosGratisRepository, GirosGratisRepository>();
builder.Services.AddScoped<IRefreshTokenRepository, RefreshTokenRepository>();

// Configuración de JWT leyendo desde appsettings.json / User Secrets
builder.Services.Configure<JwtSettings>(
    builder.Configuration.GetSection(JwtSettings.SectionName));

var jwtSettings = builder.Configuration
    .GetSection(JwtSettings.SectionName)
    .Get<JwtSettings>()
    ?? throw new InvalidOperationException("No se encontró la sección 'Jwt' en la configuración.");

if (string.IsNullOrWhiteSpace(jwtSettings.Key) ||
    Encoding.UTF8.GetByteCount(jwtSettings.Key) < 32)
{
    throw new InvalidOperationException("La clave 'Jwt:Key' no se encontró, está vacía o tiene menos de 32 bytes.");
}

builder.Services
    .AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(options =>
    {
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = jwtSettings.Issuer,
            ValidAudience = jwtSettings.Audience,
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(jwtSettings.Key)),
            RoleClaimType = "role",
            ClockSkew = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

// Inyección de Seguridad, Servicios y SlotEngine
builder.Services.AddSingleton<IPasswordHasher, PasswordHasher>();
builder.Services.AddSingleton<IJwtProvider, JwtProvider>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IUsuarioService, UsuarioService>();
builder.Services.AddScoped<IAdminService, AdminService>();
builder.Services.AddScoped<ISlotService, SlotService>();
builder.Services.AddSingleton<ISlotEngine, Casinoob.Logica.SlotEngine.SlotEngine>();

// CORS para Expo (Web, emuladores y red local en Development; orígenes explícitos en Producción)
builder.Services.AddCasinoobCors(builder.Configuration, builder.Environment);

// Controladores, ProblemDetails y OpenAPI (con soporte Bearer JWT)
builder.Services.AddProblemDetails();
builder.Services.AddControllers();
builder.Services.AddOpenApi(options =>
{
    options.AddDocumentTransformer<BearerSecuritySchemeTransformer>();
    options.AddOperationTransformer<AuthorizeOperationTransformer>();
});

var app = builder.Build();

// Manejo global de excepciones (siempre al inicio del pipeline)
app.UseMiddleware<ExceptionHandlingMiddleware>();

// Configuración del pipeline HTTP
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference(options =>
    {
        options
            .WithTitle("Casinoob API")
            .WithTheme(ScalarTheme.Purple)
            .AddPreferredSecuritySchemes(JwtBearerDefaults.AuthenticationScheme)
            .AddHttpAuthentication(JwtBearerDefaults.AuthenticationScheme, _ => { });
    });
}
else
{
    app.UseHttpsRedirection();
}

app.UseCors(CorsExtensions.PolicyName);

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
