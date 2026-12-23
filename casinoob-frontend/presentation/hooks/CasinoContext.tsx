import { listarJuegosAction } from "@/core/actions/slots.actions";
import {
  obtenerPerfilAction,
  reclamarBonoAction,
} from "@/core/actions/usuario.actions";
import type {
  BonoResponse,
  JuegoSlotResumen,
  PerfilUsuario,
  ProblemDetailsResponse,
  RegistroHistorial,
} from "@/infrastructure/interfaces";
import { useAuth } from "@/presentation/hooks/AuthContext";
import { isAxiosError } from "axios";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { Alert } from "react-native";

interface CasinoContextProps {
  perfil: PerfilUsuario | null;
  saldo: number;
  juegos: JuegoSlotResumen[];
  historial: RegistroHistorial[];
  sonidoActivo: boolean;
  puedeReclamarBono: boolean;
  proximoBonoDisponibleUtc: string | null;
  isLoadingPerfil: boolean;
  isLoadingJuegos: boolean;
  isReclamandoBono: boolean;
  errorPerfil: string | null;
  errorJuegos: string | null;
  sincronizarPerfil: () => Promise<PerfilUsuario | null>;
  cargarJuegos: () => Promise<JuegoSlotResumen[]>;
  sincronizarSaldo: (nuevoSaldo: number) => void;
  reclamarBono: () => Promise<BonoResponse | null>;
  descontarSaldo: (monto: number) => boolean;
  sumarSaldo: (monto: number) => void;
  registrarTirada: (
    registro: Omit<RegistroHistorial, "id" | "fechaUtc">,
  ) => void;
  toggleSonido: () => void;
  reiniciarHistorial: () => void;
}

const CasinoContext = createContext<CasinoContextProps | undefined>(undefined);

interface Props {
  children: ReactNode;
}

const parseApiError = (error: unknown, fallback: string): string => {
  if (isAxiosError<ProblemDetailsResponse>(error)) {
    if (!error.response) {
      return "No se pudo conectar con el servidor. Verificá tu conexión.";
    }
    return error.response.data?.detail || error.response.data?.title || fallback;
  }

  return error instanceof Error ? error.message : fallback;
};

export const CasinoProvider = ({ children }: Props) => {
  const { status, user, updateUser } = useAuth();

  const [perfil, setPerfil] = useState<PerfilUsuario | null>(null);
  const [juegos, setJuegos] = useState<JuegoSlotResumen[]>([]);
  const [historial, setHistorial] = useState<RegistroHistorial[]>([]);
  const [sonidoActivo, setSonidoActivo] = useState<boolean>(true);

  const [isLoadingPerfil, setIsLoadingPerfil] = useState<boolean>(false);
  const [isLoadingJuegos, setIsLoadingJuegos] = useState<boolean>(false);
  const [isReclamandoBono, setIsReclamandoBono] = useState<boolean>(false);
  const [errorPerfil, setErrorPerfil] = useState<string | null>(null);
  const [errorJuegos, setErrorJuegos] = useState<string | null>(null);

  const saldo = perfil?.saldo ?? user?.saldo ?? 0;
  const saldoRef = useRef<number>(saldo);
  saldoRef.current = saldo;

  const redondear = (valor: number) => Math.round(valor * 100) / 100;

  const sincronizarSaldo = useCallback(
    (nuevoSaldo: number) => {
      const redondeado = redondear(nuevoSaldo);
      saldoRef.current = redondeado;
      setPerfil((prev) => (prev ? { ...prev, saldo: redondeado } : prev));
      updateUser({ saldo: redondeado });
    },
    [updateUser],
  );

  const sincronizarPerfil = useCallback(async (): Promise<PerfilUsuario | null> => {
    setIsLoadingPerfil(true);
    setErrorPerfil(null);

    try {
      const data = await obtenerPerfilAction();
      setPerfil(data);
      saldoRef.current = data.saldo;
      updateUser({
        saldo: data.saldo,
        nombreUsuario: data.nombreUsuario,
        email: data.email,
      });
      return data;
    } catch (error) {
      const message = parseApiError(
        error,
        "No se pudo cargar el perfil del usuario.",
      );
      setErrorPerfil(message);
      return null;
    } finally {
      setIsLoadingPerfil(false);
    }
  }, [updateUser]);

  const cargarJuegos = useCallback(async (): Promise<JuegoSlotResumen[]> => {
    setIsLoadingJuegos(true);
    setErrorJuegos(null);

    try {
      const data = await listarJuegosAction();
      setJuegos(data);
      return data;
    } catch (error) {
      const message = parseApiError(
        error,
        "No se pudo cargar el catálogo de máquinas.",
      );
      setErrorJuegos(message);
      return [];
    } finally {
      setIsLoadingJuegos(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated" && user?.id) {
      setHistorial([]);
      void Promise.all([sincronizarPerfil(), cargarJuegos()]);
      return;
    }

    if (status === "unauthenticated") {
      setPerfil(null);
      setJuegos([]);
      setHistorial([]);
      setErrorPerfil(null);
      setErrorJuegos(null);
    }
  }, [status, user?.id, sincronizarPerfil, cargarJuegos]);

  const reclamarBono = useCallback(async (): Promise<BonoResponse | null> => {
    if (isReclamandoBono) return null;

    setIsReclamandoBono(true);
    try {
      const response = await reclamarBonoAction();

      saldoRef.current = response.saldoActual;
      setPerfil((prev) =>
        prev
          ? {
              ...prev,
              saldo: response.saldoActual,
              ultimoBonoUtc: response.reclamadoEnUtc,
              puedeReclamarBono: false,
              proximoBonoDisponibleUtc: response.proximoBonoDisponibleUtc,
            }
          : prev,
      );
      updateUser({ saldo: response.saldoActual });

      Alert.alert(
        "¡Bono acreditado!",
        `Se sumaron $${response.montoAcreditado.toFixed(2)} a tu saldo.`,
      );
      return response;
    } catch (error) {
      const message = parseApiError(
        error,
        "No se pudo reclamar el bono en este momento.",
      );
      Alert.alert("Bono no disponible", message);
      void sincronizarPerfil();
      return null;
    } finally {
      setIsReclamandoBono(false);
    }
  }, [isReclamandoBono, updateUser, sincronizarPerfil]);

  const descontarSaldo = (monto: number): boolean => {
    if (saldoRef.current < monto) return false;
    sincronizarSaldo(saldoRef.current - monto);
    return true;
  };

  const sumarSaldo = (monto: number) => {
    if (monto <= 0) return;
    sincronizarSaldo(saldoRef.current + monto);
  };

  const registrarTirada = (
    registro: Omit<RegistroHistorial, "id" | "fechaUtc">,
  ) => {
    const nuevo: RegistroHistorial = {
      ...registro,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fechaUtc: new Date().toISOString(),
    };

    setHistorial((prev) => [nuevo, ...prev].slice(0, 50));
  };

  const toggleSonido = () => setSonidoActivo((prev) => !prev);

  const reiniciarHistorial = () => {
    setHistorial([]);
  };

  return (
    <CasinoContext.Provider
      value={{
        perfil,
        saldo,
        juegos,
        historial,
        sonidoActivo,
        puedeReclamarBono: perfil?.puedeReclamarBono ?? false,
        proximoBonoDisponibleUtc: perfil?.proximoBonoDisponibleUtc ?? null,
        isLoadingPerfil,
        isLoadingJuegos,
        isReclamandoBono,
        errorPerfil,
        errorJuegos,
        sincronizarPerfil,
        cargarJuegos,
        sincronizarSaldo,
        reclamarBono,
        descontarSaldo,
        sumarSaldo,
        registrarTirada,
        toggleSonido,
        reiniciarHistorial,
      }}
    >
      {children}
    </CasinoContext.Provider>
  );
};

export const useCasino = () => {
  const context = useContext(CasinoContext);
  if (!context) {
    throw new Error("useCasino debe usarse dentro de un CasinoProvider");
  }
  return context;
};
