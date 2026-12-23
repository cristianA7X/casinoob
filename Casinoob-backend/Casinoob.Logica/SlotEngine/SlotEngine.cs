using System.Security.Cryptography;
using Casinoob.Logica.SlotEngine.Modelos;

namespace Casinoob.Logica.SlotEngine;

public class SlotEngine : ISlotEngine
{
    private const decimal MultiplicadorGiroGratis = 1.25m;
    private const decimal MultiplicadorWild = 1.5m;
    private const int ScattersParaBonus = 3;
    private const int GirosGratisBase = 10;
    private const int GirosGratisExtraPorScatter = 5;
    private const int MaxIntentosGrillaPerdedora = 20;

    private static readonly string[] ColoresLineas =
    [
        "#ff4757",
        "#3742fa",
        "#2ed573",
        "#ffa502",
        "#ff6b81",
        "#5352ed",
        "#7bed9f",
        "#ff9ff3",
        "#70a1ff"
    ];

    public List<LineaPagoDto> GenerarLineasPago(int reels, int rows)
    {
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(reels, 0);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(rows, 0);

        var lineas = new List<LineaPagoDto>();

        // Líneas horizontales
        for (int row = 0; row < rows; row++)
        {
            var posiciones = new List<Posicion>();
            for (int reel = 0; reel < reels; reel++)
            {
                posiciones.Add(new Posicion { Reel = reel, Row = row });
            }

            lineas.Add(new LineaPagoDto
            {
                Id = $"horizontal_{row}",
                Nombre = $"Línea {row + 1}",
                Posiciones = posiciones,
                Color = ObtenerColorLinea(lineas.Count)
            });
        }

        // Diagonales (grillas de al menos 3x3)
        if (rows >= 3 && reels >= 3)
        {
            int longitudDiagonal = Math.Min(reels, rows);

            var posicionesTlBr = new List<Posicion>();
            for (int i = 0; i < longitudDiagonal; i++)
            {
                posicionesTlBr.Add(new Posicion { Reel = i, Row = i });
            }

            lineas.Add(new LineaPagoDto
            {
                Id = "diagonal_tlbr",
                Nombre = "Diagonal ↘",
                Posiciones = posicionesTlBr,
                Color = ObtenerColorLinea(lineas.Count)
            });

            var posicionesTrBl = new List<Posicion>();
            for (int i = 0; i < longitudDiagonal; i++)
            {
                posicionesTrBl.Add(new Posicion { Reel = i, Row = rows - 1 - i });
            }

            lineas.Add(new LineaPagoDto
            {
                Id = "diagonal_trbl",
                Nombre = "Diagonal ↙",
                Posiciones = posicionesTrBl,
                Color = ObtenerColorLinea(lineas.Count)
            });
        }

        // Líneas V y V invertida (grillas de al menos 5x3)
        if (rows >= 3 && reels >= 5)
        {
            lineas.Add(new LineaPagoDto
            {
                Id = "v_shape",
                Nombre = "Línea V",
                Posiciones = new List<Posicion>
                {
                    new() { Reel = 0, Row = 0 },
                    new() { Reel = 1, Row = 1 },
                    new() { Reel = 2, Row = 2 },
                    new() { Reel = 3, Row = 1 },
                    new() { Reel = 4, Row = 0 }
                },
                Color = ObtenerColorLinea(lineas.Count)
            });

            lineas.Add(new LineaPagoDto
            {
                Id = "inv_v_shape",
                Nombre = "Línea V Inv.",
                Posiciones = new List<Posicion>
                {
                    new() { Reel = 0, Row = 2 },
                    new() { Reel = 1, Row = 1 },
                    new() { Reel = 2, Row = 0 },
                    new() { Reel = 3, Row = 1 },
                    new() { Reel = 4, Row = 2 }
                },
                Color = ObtenerColorLinea(lineas.Count)
            });
        }

        return lineas;
    }

    public SimboloMotor ObtenerSimboloAleatorio(List<SimboloMotor> simbolos)
    {
        ArgumentNullException.ThrowIfNull(simbolos);
        if (simbolos.Count == 0)
        {
            throw new ArgumentException("La lista de símbolos no puede estar vacía.", nameof(simbolos));
        }

        decimal totalProbabilidad = 0m;
        for (int i = 0; i < simbolos.Count; i++)
        {
            totalProbabilidad += simbolos[i].Probabilidad;
        }

        if (totalProbabilidad <= 0m)
        {
            throw new ArgumentException("La suma de probabilidades de los símbolos debe ser mayor a 0.", nameof(simbolos));
        }

        decimal valorAleatorio = (decimal)GenerarDoubleSeguro() * totalProbabilidad;
        decimal acumulado = 0m;

        for (int i = 0; i < simbolos.Count; i++)
        {
            acumulado += simbolos[i].Probabilidad;
            if (valorAleatorio <= acumulado)
            {
                return ClonarSimbolo(simbolos[i]);
            }
        }

        return ClonarSimbolo(simbolos[0]);
    }

    public List<List<SimboloMotor>> GenerarGrillaTirada(
        List<SimboloMotor> simbolos,
        int reels,
        int rows,
        List<LineaPagoDto> lineas,
        decimal winRate)
    {
        ArgumentNullException.ThrowIfNull(simbolos);
        ArgumentNullException.ThrowIfNull(lineas);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(reels, 0);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(rows, 0);

        if (winRate < 0m || winRate > 1m)
        {
            throw new ArgumentOutOfRangeException(nameof(winRate), "El winRate debe estar entre 0 y 1.");
        }

        bool debeGanar = (decimal)GenerarDoubleSeguro() < winRate;

        if (debeGanar && lineas.Count > 0)
        {
            var grilla = GenerarGrilla(simbolos, reels, rows);
            var lineaElegida = lineas[RandomNumberGenerator.GetInt32(lineas.Count)];

            var simbolosComunes = new List<SimboloMotor>();
            for (int i = 0; i < simbolos.Count; i++)
            {
                if (!simbolos[i].EsWild && !simbolos[i].EsScatter)
                {
                    simbolosComunes.Add(simbolos[i]);
                }
            }

            if (simbolosComunes.Count > 0)
            {
                var simboloGanador = ObtenerSimboloAleatorio(simbolosComunes);

                int cantidadBase = GenerarDoubleSeguro() < 0.7
                    ? 3
                    : GenerarDoubleSeguro() < 0.85 ? 4 : 5;

                int cantidad = Math.Min(lineaElegida.Posiciones.Count, cantidadBase);

                for (int i = 0; i < cantidad; i++)
                {
                    var pos = lineaElegida.Posiciones[i];
                    grilla[pos.Row][pos.Reel] = ClonarSimbolo(simboloGanador);
                }
            }

            return grilla;
        }

        // Si no toca ganar, intenta hasta 20 veces generar una grilla sin premios ni giros gratis
        for (int intento = 0; intento < MaxIntentosGrillaPerdedora; intento++)
        {
            var grilla = GenerarGrilla(simbolos, reels, rows);
            var evalTest = EvaluarTirada(grilla, lineas, simbolos, 1m, false);
            if (evalTest.PremioTotal == 0m && evalTest.GirosGratisGanados == 0)
            {
                return grilla;
            }
        }

        return GenerarGrilla(simbolos, reels, rows);
    }

    public ResultadoTiradaMotor EvaluarTirada(
        List<List<SimboloMotor>> grilla,
        List<LineaPagoDto> lineasActivas,
        List<SimboloMotor> todosLosSimbolos,
        decimal apuesta,
        bool esGiroGratis,
        int minWinLength = 3)
    {
        ArgumentNullException.ThrowIfNull(grilla);
        ArgumentNullException.ThrowIfNull(lineasActivas);
        ArgumentNullException.ThrowIfNull(todosLosSimbolos);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(apuesta, 0m);
        ArgumentOutOfRangeException.ThrowIfLessThanOrEqual(minWinLength, 0);

        decimal premioTotal = 0m;
        decimal premioScatter = 0m;
        int wildsUsados = 0;
        int girosGratisGanados = 0;
        var lineasGanadoras = new List<LineaPagoDto>();

        int scattersEncontrados = 0;
        for (int r = 0; r < grilla.Count; r++)
        {
            var fila = grilla[r];
            for (int c = 0; c < fila.Count; c++)
            {
                if (fila[c] is not null && fila[c].EsScatter)
                {
                    scattersEncontrados++;
                }
            }
        }

        if (scattersEncontrados >= 2)
        {
            premioScatter = scattersEncontrados * apuesta;
            if (esGiroGratis)
            {
                premioScatter = RedondearDosDecimales(premioScatter * MultiplicadorGiroGratis);
            }

            premioTotal += premioScatter;
        }

        if (scattersEncontrados >= ScattersParaBonus)
        {
            int extra = scattersEncontrados - ScattersParaBonus;
            girosGratisGanados = GirosGratisBase + (extra * GirosGratisExtraPorScatter);
        }

        for (int i = 0; i < lineasActivas.Count; i++)
        {
            var linea = lineasActivas[i];
            var simbolosLinea = new List<SimboloMotor>(linea.Posiciones.Count);

            for (int j = 0; j < linea.Posiciones.Count; j++)
            {
                var pos = linea.Posiciones[j];
                simbolosLinea.Add(grilla[pos.Row][pos.Reel]);
            }

            var (cantidad, simbolo, wildsEnLinea) = BuscarMejorCoincidencia(simbolosLinea, todosLosSimbolos);

            if (simbolo is not null && simbolo.Valor > 0m && cantidad >= minWinLength)
            {
                decimal multiplicador = 1m;
                if (cantidad == 4)
                {
                    multiplicador = 3m;
                }
                else if (cantidad >= 5)
                {
                    multiplicador = 5m;
                }

                if (wildsEnLinea > 0)
                {
                    multiplicador *= MultiplicadorWild;
                }

                decimal pago = (simbolo.Valor / 5m) * multiplicador * apuesta;
                if (esGiroGratis)
                {
                    pago *= MultiplicadorGiroGratis;
                }

                pago = Math.Max(1m, RedondearDosDecimales(pago));

                premioTotal += pago;
                wildsUsados += wildsEnLinea;
                lineasGanadoras.Add(linea);
            }
        }

        return new ResultadoTiradaMotor
        {
            Grilla = grilla,
            PremioTotal = RedondearDosDecimales(premioTotal),
            PremioScatter = RedondearDosDecimales(premioScatter),
            LineasGanadoras = lineasGanadoras,
            WildsUsados = wildsUsados,
            ScattersEncontrados = scattersEncontrados,
            GirosGratisGanados = girosGratisGanados
        };
    }

    private List<List<SimboloMotor>> GenerarGrilla(List<SimboloMotor> simbolos, int reels, int rows)
    {
        var grilla = new List<List<SimboloMotor>>(rows);

        for (int row = 0; row < rows; row++)
        {
            var fila = new List<SimboloMotor>(reels);
            for (int reel = 0; reel < reels; reel++)
            {
                fila.Add(ObtenerSimboloAleatorio(simbolos));
            }
            grilla.Add(fila);
        }

        return grilla;
    }

    private static (int Cantidad, SimboloMotor? Simbolo, int WildsUsados) BuscarMejorCoincidencia(
        List<SimboloMotor> simbolosLinea,
        List<SimboloMotor> todosLosSimbolos)
    {
        if (simbolosLinea.Count == 0 || simbolosLinea[0].EsScatter)
        {
            return (0, null, 0);
        }

        SimboloMotor? objetivo = simbolosLinea[0];

        if (objetivo.EsWild)
        {
            objetivo = null;

            for (int i = 0; i < simbolosLinea.Count; i++)
            {
                if (!simbolosLinea[i].EsWild && !simbolosLinea[i].EsScatter)
                {
                    objetivo = simbolosLinea[i];
                    break;
                }
            }

            if (objetivo is null)
            {
                for (int i = 0; i < todosLosSimbolos.Count; i++)
                {
                    var candidato = todosLosSimbolos[i];
                    if (!candidato.EsWild && !candidato.EsScatter && candidato.Valor > 0m)
                    {
                        if (objetivo is null || candidato.Valor > objetivo.Valor)
                        {
                            objetivo = candidato;
                        }
                    }
                }
            }
        }

        if (objetivo is null)
        {
            return (0, null, 0);
        }

        int cantidad = 0;
        int wildsUsados = 0;

        for (int i = 0; i < simbolosLinea.Count; i++)
        {
            var actual = simbolosLinea[i];
            if (actual.Codigo == objetivo.Codigo)
            {
                cantidad++;
            }
            else if (actual.EsWild)
            {
                cantidad++;
                wildsUsados++;
            }
            else
            {
                break;
            }
        }

        return (cantidad, objetivo, wildsUsados);
    }

    private static SimboloMotor ClonarSimbolo(SimboloMotor simbolo)
    {
        return new SimboloMotor
        {
            Codigo = simbolo.Codigo,
            Icono = simbolo.Icono,
            Valor = simbolo.Valor,
            Probabilidad = simbolo.Probabilidad,
            Color = simbolo.Color,
            EsWild = simbolo.EsWild,
            EsScatter = simbolo.EsScatter
        };
    }

    private static decimal RedondearDosDecimales(decimal valor)
    {
        return Math.Round(valor, 2, MidpointRounding.AwayFromZero);
    }

    private static double GenerarDoubleSeguro()
    {
        ulong valor = BitConverter.ToUInt64(RandomNumberGenerator.GetBytes(8), 0);
        return (valor >> 11) * (1.0 / (1UL << 53));
    }

    private static string ObtenerColorLinea(int indice)
    {
        return ColoresLineas[indice % ColoresLineas.Length];
    }
}
