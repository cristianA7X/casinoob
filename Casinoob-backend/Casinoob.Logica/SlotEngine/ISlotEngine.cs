using Casinoob.Logica.SlotEngine.Modelos;

namespace Casinoob.Logica.SlotEngine;

public interface ISlotEngine
{
    List<LineaPagoDto> GenerarLineasPago(int reels, int rows);
    SimboloMotor ObtenerSimboloAleatorio(List<SimboloMotor> simbolos);
    List<List<SimboloMotor>> GenerarGrillaTirada(
        List<SimboloMotor> simbolos,
        int reels,
        int rows,
        List<LineaPagoDto> lineas,
        decimal winRate);
    ResultadoTiradaMotor EvaluarTirada(
        List<List<SimboloMotor>> grilla,
        List<LineaPagoDto> lineasActivas,
        List<SimboloMotor> todosLosSimbolos,
        decimal apuesta,
        bool esGiroGratis,
        int minWinLength = 3);
}
