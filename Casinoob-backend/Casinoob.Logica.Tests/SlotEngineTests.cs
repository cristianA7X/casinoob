using System.Globalization;
using Casinoob.Logica.SlotEngine;
using Casinoob.Logica.SlotEngine.Modelos;

namespace Casinoob.Logica.Tests;

public class SlotEngineTests
{
    private readonly ISlotEngine _engine = new Casinoob.Logica.SlotEngine.SlotEngine();

    private static readonly SimboloMotor Cherry = new()
    {
        Codigo = "cherry",
        Icono = "🍒",
        Valor = 5m,
        Probabilidad = 0.30m,
        Color = "#ff6b6b"
    };

    private static readonly SimboloMotor Lemon = new()
    {
        Codigo = "lemon",
        Icono = "🍋",
        Valor = 10m,
        Probabilidad = 0.25m,
        Color = "#ffd93d"
    };

    private static readonly SimboloMotor Orange = new()
    {
        Codigo = "orange",
        Icono = "🍊",
        Valor = 15m,
        Probabilidad = 0.20m,
        Color = "#ff8c42"
    };

    private static readonly SimboloMotor Grapes = new()
    {
        Codigo = "grapes",
        Icono = "🍇",
        Valor = 25m,
        Probabilidad = 0.15m,
        Color = "#a8e6cf"
    };

    private static readonly SimboloMotor Star = new()
    {
        Codigo = "star",
        Icono = "⭐",
        Valor = 200m,
        Probabilidad = 0.01m,
        Color = "#ffd700"
    };

    private static readonly SimboloMotor Wild = new()
    {
        Codigo = "wild",
        Icono = "🃏",
        Valor = 0m,
        Probabilidad = 0.05m,
        Color = "#ff1493",
        EsWild = true
    };

    private static readonly SimboloMotor Scatter = new()
    {
        Codigo = "scatter",
        Icono = "🌟",
        Valor = 0m,
        Probabilidad = 0.03m,
        Color = "#ffd700",
        EsScatter = true
    };

    private static List<SimboloMotor> CrearCatalogoSimbolos() =>
        [Cherry, Lemon, Orange, Grapes, Star, Wild, Scatter];

    // Grilla 5x3 armada para que ninguna de las 7 líneas gane por accidente
    private static List<List<SimboloMotor>> CrearGrillaSinPremio() =>
    [
        [Cherry, Lemon, Orange, Grapes, Lemon],
        [Grapes, Orange, Cherry, Lemon, Grapes],
        [Lemon, Grapes, Cherry, Grapes, Orange]
    ];

    // ========================
    // GenerarLineasPago
    // ========================

    [Fact]
    public void GenerarLineasPago_Grilla3x3_Devuelve5Lineas()
    {
        // Arrange
        int reels = 3;
        int rows = 3;

        // Act
        var lineas = _engine.GenerarLineasPago(reels, rows);

        // Assert
        Assert.Equal(5, lineas.Count);
        Assert.Contains(lineas, l => l.Id == "horizontal_0" && l.Posiciones.Count == 3);
        Assert.Contains(lineas, l => l.Id == "horizontal_1" && l.Posiciones.Count == 3);
        Assert.Contains(lineas, l => l.Id == "horizontal_2" && l.Posiciones.Count == 3);
        Assert.Contains(lineas, l => l.Id == "diagonal_tlbr" && l.Posiciones.Count == 3);
        Assert.Contains(lineas, l => l.Id == "diagonal_trbl" && l.Posiciones.Count == 3);
    }

    [Fact]
    public void GenerarLineasPago_Grilla5x3_Devuelve7LineasConVyVInvertida()
    {
        // Arrange
        int reels = 5;
        int rows = 3;

        // Act
        var lineas = _engine.GenerarLineasPago(reels, rows);

        // Assert
        Assert.Equal(7, lineas.Count);
        Assert.Contains(lineas, l => l.Id == "horizontal_0" && l.Posiciones.Count == 5);
        Assert.Contains(lineas, l => l.Id == "horizontal_1" && l.Posiciones.Count == 5);
        Assert.Contains(lineas, l => l.Id == "horizontal_2" && l.Posiciones.Count == 5);
        Assert.Contains(lineas, l => l.Id == "diagonal_tlbr" && l.Posiciones.Count == 3);
        Assert.Contains(lineas, l => l.Id == "diagonal_trbl" && l.Posiciones.Count == 3);

        var lineaV = Assert.Single(lineas, l => l.Id == "v_shape");
        Assert.Equal(
            [(0, 0), (1, 1), (2, 2), (3, 1), (4, 0)],
            lineaV.Posiciones.Select(p => (p.Reel, p.Row)).ToArray());

        var lineaVInv = Assert.Single(lineas, l => l.Id == "inv_v_shape");
        Assert.Equal(
            [(0, 2), (1, 1), (2, 0), (3, 1), (4, 2)],
            lineaVInv.Posiciones.Select(p => (p.Reel, p.Row)).ToArray());
    }

    // ========================
    // EvaluarTirada - Combinaciones y WILD
    // ========================

    [Theory]
    [InlineData(3, 20)]   // (10 / 5) * 1 * 10 = 20
    [InlineData(4, 60)]   // (10 / 5) * 3 * 10 = 60
    [InlineData(5, 100)]  // (10 / 5) * 5 * 10 = 100
    public void EvaluarTirada_CombinacionSinWild_AplicaMultiplicadorPorCantidad(int cantidad, decimal premioEsperado)
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();

        grilla[0] = [Grapes, Grapes, Grapes, Grapes, Grapes];
        for (int i = 0; i < cantidad; i++)
        {
            grilla[0][i] = Lemon;
        }

        // Act
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(premioEsperado, resultado.PremioTotal);
        Assert.Equal(0, resultado.WildsUsados);
        Assert.Single(resultado.LineasGanadoras);
        Assert.Equal("horizontal_0", resultado.LineasGanadoras[0].Id);
    }

    [Theory]
    [InlineData(3, 30)]   // (10 / 5) * (1 * 1.5) * 10 = 30
    [InlineData(4, 90)]   // (10 / 5) * (3 * 1.5) * 10 = 90
    [InlineData(5, 150)]  // (10 / 5) * (5 * 1.5) * 10 = 150
    public void EvaluarTirada_CombinacionConWild_AplicaMultiplicador1Punto5(int cantidad, decimal premioEsperado)
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();

        grilla[0] = [Grapes, Grapes, Grapes, Grapes, Grapes];
        for (int i = 0; i < cantidad; i++)
        {
            grilla[0][i] = i == 1 ? Wild : Lemon;
        }

        // Act
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(premioEsperado, resultado.PremioTotal);
        Assert.Equal(1, resultado.WildsUsados);
        Assert.Single(resultado.LineasGanadoras);
        Assert.Equal("horizontal_0", resultado.LineasGanadoras[0].Id);
    }

    [Fact]
    public void EvaluarTirada_WildAlInicioDeLinea_AdoptaPrimerSimboloNormal()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Wild, Lemon, Lemon, Grapes, Cherry];

        // Act: (10 / 5) * (1 * 1.5) * 10 = 30
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(30m, resultado.PremioTotal);
        Assert.Equal(1, resultado.WildsUsados);
        Assert.Single(resultado.LineasGanadoras);
        Assert.Equal("horizontal_0", resultado.LineasGanadoras[0].Id);
    }

    [Fact]
    public void EvaluarTirada_LineaCompletaDeWilds_AdoptaSimboloDeMayorValor()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Wild, Wild, Wild, Wild, Wild];

        // Act: adopta Star (valor 200) -> (200 / 5) * (5 * 1.5) * 10 = 3000
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(3000m, resultado.PremioTotal);
        Assert.Equal(5, resultado.WildsUsados);
        Assert.Single(resultado.LineasGanadoras);
        Assert.Equal("horizontal_0", resultado.LineasGanadoras[0].Id);
    }

    [Fact]
    public void EvaluarTirada_CoincidenciaQueNoEmpiezaEnReel0_NoGana()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Cherry, Lemon, Lemon, Lemon, Lemon];

        // Act
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(0m, resultado.PremioTotal);
        Assert.Empty(resultado.LineasGanadoras);
    }

    // ========================
    // EvaluarTirada - SCATTER
    // ========================

    [Fact]
    public void EvaluarTirada_UnSoloScatter_NoPagaNiOtorgaGirosGratis()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[1][2] = Scatter;

        // Act
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(1, resultado.ScattersEncontrados);
        Assert.Equal(0m, resultado.PremioScatter);
        Assert.Equal(0m, resultado.PremioTotal);
        Assert.Equal(0, resultado.GirosGratisGanados);
        Assert.Empty(resultado.LineasGanadoras);
    }

    [Theory]
    [InlineData(2, 20, 0)]   // 2 scatters: paga 2 * 10 = 20, sin giros gratis
    [InlineData(3, 30, 10)]  // 3 scatters: paga 3 * 10 = 30, otorga 10 giros gratis
    [InlineData(4, 40, 15)]  // 4 scatters: paga 4 * 10 = 40, otorga 10 + 5 = 15 giros gratis
    [InlineData(5, 50, 20)]  // 5 scatters: paga 5 * 10 = 50, otorga 10 + 10 = 20 giros gratis
    public void EvaluarTirada_Scatters_PagaYOtorgaGirosGratisSegunCantidad(
        int cantidadScatters,
        decimal premioScatterEsperado,
        int girosGratisEsperados)
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();

        (int row, int reel)[] posicionesScatter = [(0, 0), (1, 2), (2, 4), (0, 4), (2, 1)];
        for (int i = 0; i < cantidadScatters; i++)
        {
            var (row, reel) = posicionesScatter[i];
            grilla[row][reel] = Scatter;
        }

        // Act
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(cantidadScatters, resultado.ScattersEncontrados);
        Assert.Equal(premioScatterEsperado, resultado.PremioScatter);
        Assert.Equal(premioScatterEsperado, resultado.PremioTotal);
        Assert.Equal(girosGratisEsperados, resultado.GirosGratisGanados);
        Assert.Empty(resultado.LineasGanadoras);
    }

    [Fact]
    public void EvaluarTirada_TresScattersAlineadosEnFila_NoCuentaComoLineaGanadoraPeroActivaBonus()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Scatter, Scatter, Scatter, Grapes, Lemon];

        // Act
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: false);

        // Assert
        Assert.Equal(3, resultado.ScattersEncontrados);
        Assert.Equal(30m, resultado.PremioScatter);
        Assert.Equal(30m, resultado.PremioTotal);
        Assert.Equal(10, resultado.GirosGratisGanados);
        Assert.Empty(resultado.LineasGanadoras);
    }

    // ========================
    // EvaluarTirada - Giros Gratis (×1.25) y precisión decimal(18,2)
    // ========================

    [Fact]
    public void EvaluarTirada_EnGiroGratis_AplicaMultiplicador1Punto25ALineaYScatter()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Lemon, Lemon, Lemon, Grapes, Lemon];
        grilla[1][0] = Scatter;
        grilla[2][4] = Scatter;

        // Act
        // Línea: (10 / 5) * 1 * 10 * 1.25 = 25
        // Scatter: 2 * 10 * 1.25 = 25
        // Total: 50
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: true);

        // Assert
        Assert.Equal(25m, resultado.PremioScatter);
        Assert.Equal(50m, resultado.PremioTotal);
        Assert.Single(resultado.LineasGanadoras);
        Assert.Equal("horizontal_0", resultado.LineasGanadoras[0].Id);
    }

    [Fact]
    public void EvaluarTirada_EnGiroGratisConWild_CombinaMultiplicadorWildY1Punto25()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Lemon, Wild, Lemon, Grapes, Cherry];

        // Act: (10 / 5) * (1 * 1.5) * 10 * 1.25 = 37.50
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 10m, esGiroGratis: true);

        // Assert
        Assert.Equal(37.50m, resultado.PremioTotal);
        Assert.Equal(1, resultado.WildsUsados);
        Assert.Single(resultado.LineasGanadoras);
    }

    [Theory]
    [InlineData("3.33", "4.16")] // (5 / 5) * 1 * 3.33 * 1.25 = 4.1625 -> 4.16
    [InlineData("1.14", "1.43")] // (5 / 5) * 1 * 1.14 * 1.25 = 1.4250 -> 1.43 (AwayFromZero)
    [InlineData("1.10", "1.38")] // (5 / 5) * 1 * 1.10 * 1.25 = 1.3750 -> 1.38 (AwayFromZero)
    public void EvaluarTirada_EnGiroGratisConApuestaDecimal_RedondeaADosDecimalesAwayFromZero(
        string apuestaTexto,
        string premioEsperadoTexto)
    {
        // Arrange
        var apuesta = decimal.Parse(apuestaTexto, CultureInfo.InvariantCulture);
        var premioEsperado = decimal.Parse(premioEsperadoTexto, CultureInfo.InvariantCulture);
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Cherry, Cherry, Cherry, Grapes, Lemon];

        // Act
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta, esGiroGratis: true);

        // Assert
        Assert.Equal(premioEsperado, resultado.PremioTotal);
        Assert.Equal(decimal.Round(resultado.PremioTotal, 2), resultado.PremioTotal);
    }

    [Fact]
    public void EvaluarTirada_ScatterEnGiroGratisConDecimales_RedondeaADosDecimales()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0][0] = Scatter;
        grilla[2][4] = Scatter;

        // Act: 2 * 1.17 * 1.25 = 2.925 -> 2.93 (AwayFromZero)
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 1.17m, esGiroGratis: true);

        // Assert
        Assert.Equal(2.93m, resultado.PremioScatter);
        Assert.Equal(2.93m, resultado.PremioTotal);
        Assert.Equal(decimal.Round(resultado.PremioScatter, 2), resultado.PremioScatter);
    }

    [Fact]
    public void EvaluarTirada_PagoMenorAUnoEnGiroGratis_AplicaPisoMinimoDeUno()
    {
        // Arrange
        var simbolos = CrearCatalogoSimbolos();
        var lineas = _engine.GenerarLineasPago(reels: 5, rows: 3);
        var grilla = CrearGrillaSinPremio();
        grilla[0] = [Cherry, Cherry, Cherry, Grapes, Lemon];

        // Act: (5 / 5) * 1 * 0.50 * 1.25 = 0.625 -> redondeado 0.63 -> piso mínimo 1.00
        var resultado = _engine.EvaluarTirada(grilla, lineas, simbolos, apuesta: 0.50m, esGiroGratis: true);

        // Assert
        Assert.Equal(1m, resultado.PremioTotal);
    }
}
