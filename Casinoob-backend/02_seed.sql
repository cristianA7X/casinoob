-- =========================================================
-- 02_seed.sql - Casinoob
-- =========================================================

-- 1. Máquinas tragamonedas (juegos_slot)
INSERT INTO juegos_slot (
    id,
    nombre,
    descripcion,
    icono,
    color_acento,
    reels,
    rows,
    win_rate,
    apuesta_min,
    apuesta_max,
    paso_apuesta,
    activo
)
VALUES
    ('classic', 'Classic 777', 'Tragamonedas clásica de 3 rodillos con frutas, barras y sietes.', '🍒', '#ef4444', 3, 3, 0.2500, 5.00, 50.00, 5.00, TRUE),
    ('egypt',   'Egypt Gold',  'Aventura de 5 rodillos entre pirámides, escarabajos y faraones.', '🏺', '#f59e0b', 5, 3, 0.2500, 5.00, 50.00, 5.00, TRUE),
    ('space',   'Space Spin',  'Exploración galáctica de 5 rodillos con planetas, naves y estrellas.', '🚀', '#7c3aed', 5, 3, 0.2500, 5.00, 50.00, 5.00, TRUE),
    ('gems',    'Gems Deluxe', 'Tragamonedas de 5 rodillos con gemas brillantes y diamantes.', '💎', '#06b6d4', 5, 3, 0.2500, 5.00, 50.00, 5.00, TRUE)
ON CONFLICT (id) DO NOTHING;

-- 2. Símbolos por máquina (36 registros en total: 9 por juego)
INSERT INTO simbolos (
    juego_slot_id,
    codigo,
    icono,
    valor,
    probabilidad,
    color,
    es_wild,
    es_scatter
)
VALUES
    -- CLASSIC (3x3)
    ('classic', 'cherry',  '🍒', 2.00,  0.2000, '#ef4444', FALSE, FALSE),
    ('classic', 'lemon',   '🍋', 3.00,  0.1800, '#eab308', FALSE, FALSE),
    ('classic', 'orange',  '🍊', 4.00,  0.1500, '#f97316', FALSE, FALSE),
    ('classic', 'grape',   '🍇', 5.00,  0.1200, '#a855f7', FALSE, FALSE),
    ('classic', 'bell',    '🔔', 8.00,  0.1000, '#f59e0b', FALSE, FALSE),
    ('classic', 'bar',     '🎰', 12.00, 0.0800, '#64748b', FALSE, FALSE),
    ('classic', 'seven',   '7️⃣', 25.00, 0.0500, '#dc2626', FALSE, FALSE),
    ('classic', 'wild',    '⭐', 0.00,  0.0600, '#facc15', TRUE,  FALSE),
    ('classic', 'scatter', '💎', 0.00,  0.0600, '#06b6d4', FALSE, TRUE),

    -- EGYPT (5x3)
    ('egypt', 'ankh',     '☥',  2.00,  0.2000, '#d97706', FALSE, FALSE),
    ('egypt', 'scarab',   '🪲', 3.00,  0.1800, '#10b981', FALSE, FALSE),
    ('egypt', 'eye',      '👁️', 4.00,  0.1500, '#3b82f6', FALSE, FALSE),
    ('egypt', 'cat',      '🐈', 5.00,  0.1200, '#f59e0b', FALSE, FALSE),
    ('egypt', 'camel',    '🐪', 8.00,  0.1000, '#b45309', FALSE, FALSE),
    ('egypt', 'urn',      '🏺', 12.00, 0.0800, '#92400e', FALSE, FALSE),
    ('egypt', 'pharaoh',  '👑', 25.00, 0.0500, '#eab308', FALSE, FALSE),
    ('egypt', 'wild',     '☀️', 0.00,  0.0600, '#facc15', TRUE,  FALSE),
    ('egypt', 'scatter',  '🔺', 0.00,  0.0600, '#ea580c', FALSE, TRUE),

    -- SPACE (5x3)
    ('space', 'asteroid', '☄️', 2.00,  0.2000, '#64748b', FALSE, FALSE),
    ('space', 'moon',     '🌙', 3.00,  0.1800, '#cbd5e1', FALSE, FALSE),
    ('space', 'planet',   '🪐', 4.00,  0.1500, '#a855f7', FALSE, FALSE),
    ('space', 'ufo',      '🛸', 5.00,  0.1200, '#22c55e', FALSE, FALSE),
    ('space', 'alien',    '👽', 8.00,  0.1000, '#10b981', FALSE, FALSE),
    ('space', 'astro',    '👨‍🚀', 12.00, 0.0800, '#38bdf8', FALSE, FALSE),
    ('space', 'rocket',   '🚀', 25.00, 0.0500, '#7c3aed', FALSE, FALSE),
    ('space', 'wild',     '🌌', 0.00,  0.0600, '#8b5cf6', TRUE,  FALSE),
    ('space', 'scatter',  '🌟', 0.00,  0.0600, '#facc15', FALSE, TRUE),

    -- GEMS (5x3)
    ('gems', 'amethyst',  '🟣', 2.00,  0.2000, '#9333ea', FALSE, FALSE),
    ('gems', 'sapphire',  '🔵', 3.00,  0.1800, '#2563eb', FALSE, FALSE),
    ('gems', 'emerald',   '🟢', 4.00,  0.1500, '#16a34a', FALSE, FALSE),
    ('gems', 'topaz',     '🟡', 5.00,  0.1200, '#eab308', FALSE, FALSE),
    ('gems', 'ruby',      '🔴', 8.00,  0.1000, '#dc2626', FALSE, FALSE),
    ('gems', 'crystal',   '🔮', 12.00, 0.0800, '#a855f7', FALSE, FALSE),
    ('gems', 'diamond',   '💎', 25.00, 0.0500, '#06b6d4', FALSE, FALSE),
    ('gems', 'wild',      '✨', 0.00,  0.0600, '#facc15', TRUE,  FALSE),
    ('gems', 'scatter',   '👑', 0.00,  0.0600, '#ec4899', FALSE, TRUE)
ON CONFLICT (juego_slot_id, codigo) DO NOTHING;

-- 3. Validación final
SELECT
    j.id,
    j.nombre,
    j.reels,
    j.rows,
    j.win_rate,
    COUNT(s.id) AS total_simbolos,
    SUM(s.probabilidad) AS suma_probabilidad
FROM juegos_slot j
LEFT JOIN simbolos s ON s.juego_slot_id = j.id
GROUP BY j.id, j.nombre, j.reels, j.rows, j.win_rate
ORDER BY j.id;
