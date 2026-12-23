namespace Casinoob.Logica.Excepciones;

public abstract class CasinoobException : Exception
{
    protected CasinoobException(string message) : base(message)
    {
    }
}
