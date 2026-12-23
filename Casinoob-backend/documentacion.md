# Documentación Técnica — Backend `casinoob`

Arquitectura del backend autoritativo para la aplicación móvil de tragamonedas **casinoob**, desarrollado en **.NET 10**, **Entity Framework Core 10** y **PostgreSQL** bajo enfoque **Database-First (Scaffold)** y **Arquitectura en 3 Capas** (`Datos`, `Logica`, `Presentacion`) con uso de interfaces y DTOs.

---

## 1. Principios de Diseño y Stack

* **Servidor autoritativo:** El backend controla el saldo, las probabilidades (`win_rate`), la generación de grillas, el cálculo de premios, los giros gratis y el cooldown del bono (12 h). El frontend solo dispara la petición y renderiza la animación visual y los sonidos.
* **Sin binarios en base de datos:** PostgreSQL almacena únicamente reglas matemáticas y metadatos livianos (`reels`, `rows`, `win_rate`, valores, probabilidades, emojis y códigos hexadecimales). Los archivos de audio (`.mp3`/`.wav`) y futuros sprites permanecen en Expo (o CDN) vinculados por `codigo`.
* **Stack tecnológico:**
  * **.NET 10** (ASP.NET Core Web API)
  * **PostgreSQL** (diseño inicial local en **pgAdmin** + migración a instancia cloud en **Neon / Supabase**)
  * **EF Core 10 + `Npgsql.EntityFrameworkCore.PostgreSQL`** (Database-First mediante `dotnet ef dbcontext scaffold`)
  * **Autenticación:** JWT Bearer + Refresh Tokens persistidos
  * **Testing:** xUnit (pruebas unitarias del motor de slots)

---

## 2. Modelo de Datos (PostgreSQL — Database-First)

Todas las columnas monetarias utilizan `numeric(18,2)` (`decimal` en C#) y todas las fechas utilizan `timestamptz` (UTC). El esquema se versiona en `database/01_schema.sql` y los datos iniciales en `database/02_seed.sql`.

| Tabla | Columnas clave | Propósito y reglas |
|---|---|---|
| **`usuarios`** | `id (uuid PK)`, `email (unique)`, `nombre_usuario (unique)`, `password_hash`, `saldo (numeric 18,2)`, `ultimo_bono_utc`, `activo`, `creado_en_utc` | Cuenta del jugador y saldo materializado (inicia en `$100`). Incluye `CHECK (saldo >= 0)` para impedir saldos negativos a nivel motor. |
| **`refresh_tokens`** | `id (uuid PK)`, `usuario_id (FK)`, `token_hash`, `expira_en_utc`, `revocado_en_utc`, `creado_en_utc` | Gestión de sesiones prolongadas en mobile con rotación y revocación de tokens. |
| **`juegos_slot`** | `id (varchar 30 PK)`, `nombre`, `descripcion`, `icono`, `color_acento`, `reels`, `rows`, `win_rate (numeric 5,4)`, `apuesta_min`, `apuesta_max`, `paso_apuesta`, `activo` | Catálogo de máquinas (`classic`, `egypt`, `space`, `gems`), con rango de apuesta `$5–$50` (paso `$5`) y `win_rate = 0.25`. |
| **`simbolos`** | `id (uuid PK)`, `juego_slot_id (FK)`, `codigo`, `icono`, `valor (numeric 18,2)`, `probabilidad (numeric 5,4)`, `color`, `es_wild`, `es_scatter` | Los 9 símbolos por máquina. `codigo` actúa como clave estable para mapear assets en el frontend. |
| **`usuario_giros_gratis`** | `usuario_id (PK, FK)`, `juego_slot_id (PK, FK)`, `cantidad_restante (int)`, `apuesta_base (numeric 18,2)`, `actualizado_en_utc` | Persiste los giros gratis por usuario y máquina, congelando `apuesta_base` para evitar que el jugador suba la apuesta durante el bonus. |
| **`tiradas`** | `id (uuid PK)`, `usuario_id (FK)`, `juego_slot_id (FK)`, `apuesta`, `premio_total`, `premio_scatter`, `fue_giro_gratis`, `scatters_encontrados`, `wilds_usados`, `giros_gratis_ganados`, `grilla_json (jsonb)`, `lineas_ganadoras_json (jsonb)`, `fecha_utc` | Historial completo y auditable de cada jugada. Al guardar grilla y líneas en `jsonb`, cualquier tirada es reproducible. |
| **`movimientos_saldo`** | `id (uuid PK)`, `usuario_id (FK)`, `tirada_id (uuid? FK)`, `tipo (varchar 30)`, `monto (numeric 18,2)`, `saldo_anterior`, `saldo_posterior`, `descripcion`, `fecha_utc` | Libro contable inmutable (*ledger*). Tipos: `BonoInicial` (`+$100`), `Bono12h` (`+$50`), `Apuesta` (`-X`), `Premio` (`+Y`). Garantiza que `SUM(monto) == usuarios.saldo`. |

**Índices definidos en `01_schema.sql`:**
* `tiradas (usuario_id, fecha_utc DESC)` — optimiza la consulta de las últimas 50 tiradas del usuario.
* `movimientos_saldo (usuario_id, fecha_utc DESC)` — optimiza la consulta del extracto contable.
* `UNIQUE (juego_slot_id, codigo)` en `simbolos` — evita símbolos duplicados dentro de una misma máquina.

---

## 3. Estructura de la Solución (.NET 10 — 3 Capas)

Solución vacía (`Casinoob.slnx`) con un proyecto por capa, interfaces para desacoplar dependencias y DTOs para los contratos de entrada y salida:

```text
Casinoob.Backend/
├── database/
│   ├── 01_schema.sql              # Tablas, PKs, FKs, CHECKs e índices (pgAdmin)
│   └── 02_seed.sql                # Seed idempotente de las 4 máquinas y 36 símbolos
│
├── Casinoob.slnx
├── src/
│   ├── Casinoob.Datos/            # Capa de Acceso a Datos
│   │   ├── Scaffold/              # Salida de `dotnet ef dbcontext scaffold` (CasinoDbContext + entidades)
│   │   ├── Interfaces/            # IUnitOfWork, IUsuarioRepository, IJuegoSlotRepository, etc.
│   │   └── Repositories/          # Implementaciones con EF Core, transacciones y bloqueo FOR UPDATE
│   │
│   ├── Casinoob.Logica/           # Capa de Lógica de Negocio
│   │   ├── Engine/                # SlotEngine (cálculo puro de grillas, líneas, WILD x1.5, SCATTER, giros gratis x1.25)
│   │   ├── DTOs/                  # Requests y Responses tipados por módulo
│   │   ├── Interfaces/            # IAuthService, IUsuarioService, ISlotService, IPasswordHasher, IJwtProvider
│   │   ├── Services/              # AuthService, UsuarioService, SlotService
│   │   └── Exceptions/            # SaldoInsuficienteException, BonoEnCooldownException, RecursoNoEncontradoException
│   │
│   └── Casinoob.Presentacion/     # Capa de Presentación (ASP.NET Core Web API)
│       ├── Controllers/           # AuthController, UsuarioController, SlotsController
│       ├── Middlewares/           # ExceptionHandlingMiddleware (ProblemDetails RFC 7807)
│       └── Program.cs             # DI, DbContext, JWT Bearer, CORS y Swagger/OpenAPI
│
└── tests/
    └── Casinoob.Logica.Tests/     # Pruebas unitarias (xUnit) del motor SlotEngine
```

**Dependencias entre proyectos:**
* `Casinoob.Presentacion` → referencia a `Casinoob.Logica` (y a `Casinoob.Datos` únicamente en `Program.cs` para registrar `CasinoDbContext` y los repositorios en DI).
* `Casinoob.Logica` → referencia a `Casinoob.Datos` (consume interfaces de repositorios y `IUnitOfWork`).
* `Casinoob.Datos` → sin referencias a capas superiores; aísla el código autogenerado del scaffold dentro de `Scaffold/` para permitir regeneraciones con `--force` sin pisar repositorios ni lógica.

---

## 4. Flujos Transaccionales Críticos

Todas las operaciones que modifican dinero corren dentro de una única transacción de PostgreSQL (`IUnitOfWork.BeginTransactionAsync`) y bloquean la fila del usuario (`SELECT ... FOR UPDATE`) para evitar condiciones de carrera ante peticiones simultáneas.

### A. Ejecución de Tirada (`POST /api/slots/{juegoId}/girar`)
1. **Validación previa:** Verifica que `juegoId` exista y esté activo, y que `apuesta` respete `apuesta_min`, `apuesta_max` y `paso_apuesta`.
2. **Transacción y bloqueo:** Inicia transacción y bloquea la fila del usuario en `usuarios`.
3. **Resolución de costo:**
   * **Si tiene giros gratis** (`usuario_giros_gratis.cantidad_restante > 0`): descuenta 1 giro, el débito de saldo es `$0` y se usa `apuesta_base` para calcular los pagos.
   * **Si es tirada normal:** valida `usuario.Saldo >= apuesta`, descuenta el monto de `usuarios.saldo` e inserta en `movimientos_saldo` (`tipo = 'Apuesta'`, `monto = -apuesta`).
4. **Cálculo en memoria:** Ejecuta `SlotEngine` usando `Random.Shared` y `decimal`, aplicando las reglas del juego (líneas 3×3 / 5×3, `WILD` ×1.5, `SCATTER` y multiplicador de giro gratis ×1.25).
5. **Persistencia del resultado:**
   * Inserta el registro en `tiradas` (con `grilla_json` y `lineas_ganadoras_json`).
   * Si `premioTotal > 0`: suma a `usuarios.saldo` e inserta en `movimientos_saldo` (`tipo = 'Premio'`, `monto = +premioTotal`, `tirada_id`).
   * Si `girosGratisGanados > 0`: hace upsert en `usuario_giros_gratis` sumando los giros y fijando `apuesta_base` si estaba en `0`.
6. **Commit:** Confirma la transacción y devuelve `GirarResponseDto` (`grilla`, `lineasGanadoras`, `premioTotal`, `premioScatter`, `wildsUsados`, `scattersEncontrados`, `girosGratisGanados`, `girosGratisRestantes`, `nuevoSaldo`).

### B. Reclamo de Bono cada 12 horas (`POST /api/usuario/bono`)
1. Inicia transacción y bloquea la fila del usuario.
2. Verifica `utcNow - usuario.UltimoBonoUtc >= 12 horas`. Si no se cumple, lanza `BonoEnCooldownException` (`409 Conflict`) informando el tiempo restante.
3. Acredita `$50` en `usuarios.saldo`, actualiza `ultimo_bono_utc = utcNow`, inserta en `movimientos_saldo` (`tipo = 'Bono12h'`, `monto = +50`) y hace **commit**.

### C. Registro de Usuario (`POST /api/auth/register`)
1. Valida unicidad de `email` y `nombre_usuario`, hashea la contraseña y crea el usuario con `saldo = 100`.
2. Dentro de la misma transacción inserta en `movimientos_saldo` (`tipo = 'BonoInicial'`, `monto = +100`), emite Access Token (JWT) + Refresh Token y hace **commit**.

---

## 5. Contrato de Endpoints (API REST)

| Módulo | Método y Ruta | Auth | Descripción |
|---|---|---|---|
| **Auth** | `POST /api/auth/register` | Pública | Registra usuario con `$100` iniciales y devuelve JWT + Refresh Token. |
| **Auth** | `POST /api/auth/login` | Pública | Valida credenciales y devuelve JWT + Refresh Token. |
| **Auth** | `POST /api/auth/refresh` | Pública | Rota el Refresh Token y emite un nuevo JWT. |
| **Auth** | `POST /api/auth/logout` | `[Authorize]` | Revoca el Refresh Token activo. |
| **Usuario** | `GET /api/usuario/perfil` | `[Authorize]` | Devuelve saldo actual, disponibilidad del bono y tiempo restante. |
| **Usuario** | `POST /api/usuario/bono` | `[Authorize]` | Reclama el bono de `$50` cada 12 horas. |
| **Usuario** | `GET /api/usuario/historial?limit=50` | `[Authorize]` | Devuelve las últimas tiradas ordenadas por fecha descendente. |
| **Usuario** | `GET /api/usuario/movimientos` | `[Authorize]` | Devuelve el extracto paginado de `movimientos_saldo`. |
| **Slots** | `GET /api/slots` | `[Authorize]` | Lista las máquinas activas con los giros gratis pendientes del usuario. |
| **Slots** | `GET /api/slots/{juegoId}` | `[Authorize]` | Devuelve el detalle de una máquina, sus símbolos y estado de giros gratis. |
| **Slots** | `POST /api/slots/{juegoId}/girar` | `[Authorize]` | Ejecuta una tirada transaccional y devuelve la grilla final y premios. |

---

## 6. Entorno, Base en la Nube e Integración con el Equipo Frontend

* **Flujo de base de datos:** Se desarrolla y valida primero en **pgAdmin (local)** ejecutando `01_schema.sql` y `02_seed.sql`, y luego se migra el mismo esquema a **PostgreSQL en la nube (Neon o Supabase)** con `SSL Mode=Require`. Si el proveedor usa pooler (PgBouncer), se mantiene la *connection string* directa para el scaffold y la *pooled* para el tráfico de la API.
* **Integración con Expo (`casinoob`):**
  * La API expone **Swagger/OpenAPI** (con soporte Bearer Token) y **CORS** habilitado para desarrollo.
  * El equipo frontend consume los endpoints autenticados guardando los tokens en `expo-secure-store`, reemplaza el estado en memoria de `CasinoContext` por `/api/usuario/*`, y adapta `useSlotMachine` para iniciar la animación local de rodillos y frenarlos con la `grilla` devuelta por `POST /api/slots/{juegoId}/girar`.
  * En pruebas locales con dispositivos físicos (Expo Go), el frontend apunta a la IP local del backend o a un **Visual Studio Dev Tunnel** (HTTPS).