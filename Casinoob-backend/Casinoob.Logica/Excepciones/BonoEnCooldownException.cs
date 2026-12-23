namespace Casinoob.Logica.Excepciones;

public class BonoEnCooldownException : ConflictoException
{
    public DateTime? ProximoBonoDisponibleUtc { get; }

    public BonoEnCooldownException(
        string message,
        DateTime? proximoBonoDisponibleUtc = null)
        : base(message)
    {
        ProximoBonoDisponibleUtc = proximoBonoDisponibleUtc;
    }
}
