namespace Casinoob.Logica.Excepciones;

public class SaldoInsuficienteException : ReglaNegocioException
{
    public SaldoInsuficienteException(
        string message = "Saldo insuficiente para realizar la apuesta.")
        : base(message)
    {
    }
}
