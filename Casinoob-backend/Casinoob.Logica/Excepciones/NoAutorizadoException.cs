namespace Casinoob.Logica.Excepciones;

public class NoAutorizadoException : CasinoobException
{
    public NoAutorizadoException(string message) : base(message)
    {
    }
}
