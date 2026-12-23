-- =========================================================
-- 01_schema.sql - Casinoob
-- =========================================================

-- 1. usuarios
CREATE TABLE IF NOT EXISTS usuarios (
    id              UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255)    NOT NULL,
    nombre_usuario  VARCHAR(50)     NOT NULL,
    password_hash   TEXT            NOT NULL,
    saldo           NUMERIC(18, 2)  NOT NULL DEFAULT 100.00,
    ultimo_bono_utc TIMESTAMPTZ     NULL,
    activo          BOOLEAN         NOT NULL DEFAULT TRUE,
    creado_en_utc   TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT uq_usuarios_email          UNIQUE (email),
    CONSTRAINT uq_usuarios_nombre_usuario UNIQUE (nombre_usuario),
    CONSTRAINT ck_usuarios_saldo_no_neg   CHECK (saldo >= 0)
);

-- 2. refresh_tokens
CREATE TABLE IF NOT EXISTS refresh_tokens (
    id              UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id      UUID        NOT NULL,
    token_hash      TEXT        NOT NULL,
    expira_en_utc   TIMESTAMPTZ NOT NULL,
    revocado_en_utc TIMESTAMPTZ NULL,
    creado_en_utc   TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_refresh_tokens_usuario    FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT uq_refresh_tokens_token_hash UNIQUE (token_hash)
);

CREATE INDEX IF NOT EXISTS ix_refresh_tokens_usuario_id
    ON refresh_tokens (usuario_id);

-- 3. juegos_slot
CREATE TABLE IF NOT EXISTS juegos_slot (
    id           VARCHAR(30)    PRIMARY KEY,
    nombre       VARCHAR(80)    NOT NULL,
    descripcion  TEXT           NOT NULL DEFAULT '',
    icono        VARCHAR(20)    NOT NULL,
    color_acento VARCHAR(20)    NOT NULL,
    reels        INTEGER        NOT NULL,
    rows         INTEGER        NOT NULL,
    win_rate     NUMERIC(5, 4)  NOT NULL DEFAULT 0.2500,
    apuesta_min  NUMERIC(18, 2) NOT NULL DEFAULT 5.00,
    apuesta_max  NUMERIC(18, 2) NOT NULL DEFAULT 50.00,
    paso_apuesta NUMERIC(18, 2) NOT NULL DEFAULT 5.00,
    activo       BOOLEAN        NOT NULL DEFAULT TRUE,

    CONSTRAINT ck_juegos_slot_reels_pos   CHECK (reels > 0),
    CONSTRAINT ck_juegos_slot_rows_pos    CHECK (rows > 0),
    CONSTRAINT ck_juegos_slot_win_rate    CHECK (win_rate >= 0 AND win_rate <= 1),
    CONSTRAINT ck_juegos_slot_apuesta_rng CHECK (apuesta_min > 0 AND apuesta_max >= apuesta_min),
    CONSTRAINT ck_juegos_slot_paso_pos    CHECK (paso_apuesta > 0)
);

-- 4. simbolos
CREATE TABLE IF NOT EXISTS simbolos (
    id            UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    juego_slot_id VARCHAR(30)    NOT NULL,
    codigo        VARCHAR(30)    NOT NULL,
    icono         VARCHAR(20)    NOT NULL,
    valor         NUMERIC(18, 2) NOT NULL,
    probabilidad  NUMERIC(5, 4)  NOT NULL,
    color         VARCHAR(20)    NOT NULL,
    es_wild       BOOLEAN        NOT NULL DEFAULT FALSE,
    es_scatter    BOOLEAN        NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_simbolos_juego_slot  FOREIGN KEY (juego_slot_id) REFERENCES juegos_slot (id) ON DELETE CASCADE,
    CONSTRAINT uq_simbolos_juego_cod   UNIQUE (juego_slot_id, codigo),
    CONSTRAINT ck_simbolos_valor_nn    CHECK (valor >= 0),
    CONSTRAINT ck_simbolos_prob_rango  CHECK (probabilidad >= 0 AND probabilidad <= 1)
);

-- 5. usuario_giros_gratis
CREATE TABLE IF NOT EXISTS usuario_giros_gratis (
    usuario_id         UUID           NOT NULL,
    juego_slot_id      VARCHAR(30)    NOT NULL,
    cantidad_restante  INTEGER        NOT NULL DEFAULT 0,
    apuesta_base       NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    actualizado_en_utc TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    CONSTRAINT pk_usuario_giros_gratis   PRIMARY KEY (usuario_id, juego_slot_id),
    CONSTRAINT fk_giros_gratis_usuario     FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE CASCADE,
    CONSTRAINT fk_giros_gratis_juego_slot  FOREIGN KEY (juego_slot_id) REFERENCES juegos_slot (id) ON DELETE CASCADE,
    CONSTRAINT ck_giros_gratis_cantidad    CHECK (cantidad_restante >= 0),
    CONSTRAINT ck_giros_gratis_apuesta_pos CHECK (apuesta_base >= 0)
);

-- 6. tiradas
CREATE TABLE IF NOT EXISTS tiradas (
    id                    UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id            UUID           NOT NULL,
    juego_slot_id         VARCHAR(30)    NOT NULL,
    apuesta               NUMERIC(18, 2) NOT NULL,
    premio_total          NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    premio_scatter        NUMERIC(18, 2) NOT NULL DEFAULT 0.00,
    fue_giro_gratis       BOOLEAN        NOT NULL DEFAULT FALSE,
    scatters_encontrados  INTEGER        NOT NULL DEFAULT 0,
    wilds_usados          INTEGER        NOT NULL DEFAULT 0,
    giros_gratis_ganados  INTEGER        NOT NULL DEFAULT 0,
    grilla_json           JSONB          NOT NULL,
    lineas_ganadoras_json JSONB          NOT NULL DEFAULT '[]'::jsonb,
    fecha_utc             TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_tiradas_usuario        FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT fk_tiradas_juego_slot     FOREIGN KEY (juego_slot_id) REFERENCES juegos_slot (id) ON DELETE RESTRICT,
    CONSTRAINT ck_tiradas_apuesta        CHECK (apuesta >= 0),
    CONSTRAINT ck_tiradas_premio_total   CHECK (premio_total >= 0),
    CONSTRAINT ck_tiradas_premio_scatter CHECK (premio_scatter >= 0),
    CONSTRAINT ck_tiradas_scatters       CHECK (scatters_encontrados >= 0),
    CONSTRAINT ck_tiradas_wilds          CHECK (wilds_usados >= 0),
    CONSTRAINT ck_tiradas_giros_gratis   CHECK (giros_gratis_ganados >= 0)
);

-- 7. movimientos_saldo
CREATE TABLE IF NOT EXISTS movimientos_saldo (
    id              UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
    usuario_id      UUID           NOT NULL,
    tirada_id       UUID           NULL,
    tipo            VARCHAR(30)    NOT NULL,
    monto           NUMERIC(18, 2) NOT NULL,
    saldo_anterior  NUMERIC(18, 2) NOT NULL,
    saldo_posterior NUMERIC(18, 2) NOT NULL,
    descripcion     VARCHAR(255)   NULL,
    fecha_utc       TIMESTAMPTZ    NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_movimientos_usuario   FOREIGN KEY (usuario_id) REFERENCES usuarios (id) ON DELETE RESTRICT,
    CONSTRAINT fk_movimientos_tirada    FOREIGN KEY (tirada_id) REFERENCES tiradas (id) ON DELETE RESTRICT,
    CONSTRAINT ck_movimientos_tipo      CHECK (tipo IN ('BonoInicial', 'Bono12h', 'Apuesta', 'Premio')),
    CONSTRAINT ck_movimientos_saldos_nn CHECK (saldo_anterior >= 0 AND saldo_posterior >= 0),
    CONSTRAINT ck_movimientos_cuadre    CHECK (saldo_anterior + monto = saldo_posterior)
);

-- 8. Índices
CREATE INDEX IF NOT EXISTS ix_tiradas_usuario_fecha
    ON tiradas (usuario_id, fecha_utc DESC);

CREATE INDEX IF NOT EXISTS ix_movimientos_saldo_usuario_fecha
    ON movimientos_saldo (usuario_id, fecha_utc DESC);
