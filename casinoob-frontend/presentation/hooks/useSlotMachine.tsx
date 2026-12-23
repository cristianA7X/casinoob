import {
  girarSlotAction,
  obtenerJuegoPorIdAction,
} from "@/core/actions/slots.actions";
import type {
  JuegoSlotDetalle,
  LineaPago,
  ProblemDetailsResponse,
  Simbolo,
} from "@/infrastructure/interfaces";
import { useCasino } from "@/presentation/hooks/CasinoContext";
import { useSonidos } from "@/presentation/hooks/useSonidos";
import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState } from "react";

export type SlotErrorCode = "SALDO_INSUFICIENTE" | "REGLA_NEGOCIO" | "ERROR";

export interface SlotError {
  codigo: SlotErrorCode;
  mensaje: string;
}

const obtenerSimboloAleatorio = (simbolos: Simbolo[]): Simbolo =>
  simbolos[Math.floor(Math.random() * simbolos.length)];

const generarGrillaVisual = (
  simbolos: Simbolo[],
  reels: number,
  rows: number,
): Simbolo[][] => {
  if (simbolos.length === 0) return [];
  return Array.from({ length: rows }, () =>
    Array.from({ length: reels }, () => obtenerSimboloAleatorio(simbolos)),
  );
};

const extraerErrorApi = (error: unknown, fallback: string): SlotError => {
  if (isAxiosError<ProblemDetailsResponse>(error)) {
    if (!error.response) {
      return {
        codigo: "ERROR",
        mensaje: "No se pudo conectar con el servidor. Verificá tu conexión.",
      };
    }

    const data = error.response.data as
      | (ProblemDetailsResponse & Record<string, unknown>)
      | undefined;

    const rawCode = String(
      data?.code ??
        data?.codigo ??
        data?.errorCode ??
        data?.title ??
        data?.type ??
        "",
    ).toUpperCase();

    if (rawCode.includes("SALDO_INSUFICIENTE")) {
      return {
        codigo: "SALDO_INSUFICIENTE",
        mensaje:
          data?.detail ||
          "No tenés saldo suficiente para esta apuesta. Reclamá el bono en el Lobby.",
      };
    }

    if (rawCode.includes("REGLA_NEGOCIO")) {
      return {
        codigo: "REGLA_NEGOCIO",
        mensaje:
          data?.detail ||
          "La tirada no cumple con las reglas actuales de la máquina.",
      };
    }

    return {
      codigo: "ERROR",
      mensaje: data?.detail || data?.title || fallback,
    };
  }

  return {
    codigo: "ERROR",
    mensaje: error instanceof Error ? error.message : fallback,
  };
};

export const useSlotMachine = (juegoId?: string) => {
  const { saldo, sincronizarSaldo, sincronizarPerfil } = useCasino();
  const sonidos = useSonidos();

  const [juego, setJuego] = useState<JuegoSlotDetalle | null>(null);
  const [isLoadingJuego, setIsLoadingJuego] = useState<boolean>(true);
  const [errorJuego, setErrorJuego] = useState<string | null>(null);
  const [errorTirada, setErrorTirada] = useState<SlotError | null>(null);

  const [grilla, setGrilla] = useState<Simbolo[][]>([]);
  const [apuesta, setApuesta] = useState<number>(0);
  const [apuestaBase, setApuestaBase] = useState<number>(0);
  const [girando, setGirando] = useState<boolean>(false);
  const [lineasGanadoras, setLineasGanadoras] = useState<LineaPago[]>([]);
  const [mensaje, setMensaje] = useState<string>(
    "Tocá GIRAR para probar suerte",
  );
  const [girosGratisRestantes, setGirosGratisRestantes] = useState<number>(0);

  const girandoRef = useRef<boolean>(false);
  const montadoRef = useRef<boolean>(true);
  const juegoIdActivoRef = useRef<string | undefined>(juegoId);
  const saldoPendienteRef = useRef<number | null>(null);

  const intervalosRef = useRef<ReturnType<typeof setInterval>[]>([]);
  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const sonidosRef = useRef(sonidos);
  sonidosRef.current = sonidos;

  const sincronizarSaldoRef = useRef(sincronizarSaldo);
  sincronizarSaldoRef.current = sincronizarSaldo;

  const limpiarTimers = useCallback(() => {
    intervalosRef.current.forEach(clearInterval);
    timeoutsRef.current.forEach(clearTimeout);
    intervalosRef.current = [];
    timeoutsRef.current = [];
  }, []);

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      limpiarTimers();
      sonidosRef.current.stopSpin();
      if (saldoPendienteRef.current !== null) {
        sincronizarSaldoRef.current(saldoPendienteRef.current);
        saldoPendienteRef.current = null;
      }
    };
  }, [limpiarTimers]);

  const cargarJuego = useCallback(async () => {
    juegoIdActivoRef.current = juegoId;
    limpiarTimers();
    sonidosRef.current.stopSpin();
    girandoRef.current = false;
    setGirando(false);
    setErrorTirada(null);

    if (!juegoId) {
      setJuego(null);
      setErrorJuego("No se especificó una máquina válida.");
      setIsLoadingJuego(false);
      return;
    }

    setIsLoadingJuego(true);
    setErrorJuego(null);
    setLineasGanadoras([]);

    try {
      const detalle = await obtenerJuegoPorIdAction(juegoId);
      if (!montadoRef.current || juegoIdActivoRef.current !== juegoId) return;

      const tieneGratis = detalle.girosGratisRestantes > 0;
      setJuego(detalle);
      setGrilla(
        generarGrillaVisual(detalle.simbolos, detalle.reels, detalle.rows),
      );
      setGirosGratisRestantes(detalle.girosGratisRestantes);
      setApuestaBase(detalle.apuestaBase);
      setApuesta(
        tieneGratis && detalle.apuestaBase > 0
          ? detalle.apuestaBase
          : detalle.apuestaMin,
      );
      setMensaje(
        tieneGratis
          ? `Tenés ${detalle.girosGratisRestantes} giros gratis disponibles`
          : "Tocá GIRAR para probar suerte",
      );
    } catch (error) {
      if (!montadoRef.current || juegoIdActivoRef.current !== juegoId) return;
      setJuego(null);
      setErrorJuego(
        extraerErrorApi(error, "No se pudo cargar el detalle de la máquina.")
          .mensaje,
      );
    } finally {
      if (montadoRef.current && juegoIdActivoRef.current === juegoId) {
        setIsLoadingJuego(false);
      }
    }
  }, [juegoId, limpiarTimers]);

  useEffect(() => {
    void cargarJuego();
  }, [cargarJuego]);

  const cambiarApuesta = (delta: number) => {
    if (!juego || girandoRef.current || girosGratisRestantes > 0) return;

    const nueva = apuesta + delta * juego.pasoApuesta;
    if (nueva >= juego.apuestaMin && nueva <= juego.apuestaMax) {
      setApuesta(nueva);
      setErrorTirada(null);
      sonidosRef.current.playCoin();
    }
  };

  const girar = async () => {
    if (girandoRef.current || !juego || juego.simbolos.length === 0) return;

    const esGiroGratis = girosGratisRestantes > 0;
    const apuestaAEnviar =
      esGiroGratis && apuestaBase > 0 ? apuestaBase : apuesta;

    if (!esGiroGratis && saldo < apuestaAEnviar) {
      const errorSaldo: SlotError = {
        codigo: "SALDO_INSUFICIENTE",
        mensaje: "No tenés saldo suficiente. Reclamá el bono en el Lobby.",
      };
      setErrorTirada(errorSaldo);
      setMensaje(errorSaldo.mensaje);
      return;
    }

    girandoRef.current = true;
    setGirando(true);
    setErrorTirada(null);
    setLineasGanadoras([]);

    if (esGiroGratis) {
      setMensaje("Giro gratis en curso...");
    } else {
      sonidosRef.current.playCoin();
      setMensaje("Girando rodillos...");
    }

    sonidosRef.current.playSpin();
    limpiarTimers();

    for (let reel = 0; reel < juego.reels; reel++) {
      const intervalo = setInterval(() => {
        setGrilla((prev) =>
          prev.map((fila) => {
            const nuevaFila = [...fila];
            nuevaFila[reel] = obtenerSimboloAleatorio(juego.simbolos);
            return nuevaFila;
          }),
        );
      }, 75);

      intervalosRef.current.push(intervalo);
    }

    try {
      const respuesta = await girarSlotAction(juego.id, apuestaAEnviar);

      if (!montadoRef.current || juegoIdActivoRef.current !== juego.id) {
        sincronizarSaldoRef.current(respuesta.saldoActual);
        return;
      }

      saldoPendienteRef.current = respuesta.saldoActual;

      for (let reel = 0; reel < juego.reels; reel++) {
        const tiempoFrenado = 450 + reel * 240;

        const timeout = setTimeout(() => {
          const intervalo = intervalosRef.current[reel];
          if (intervalo) clearInterval(intervalo);

          setGrilla((prev) =>
            prev.map((fila, rowIndex) => {
              const nuevaFila = [...fila];
              nuevaFila[reel] =
                respuesta.grilla[rowIndex]?.[reel] ?? fila[reel];
              return nuevaFila;
            }),
          );

          sonidosRef.current.playReelStop();

          if (reel === juego.reels - 1) {
            sonidosRef.current.stopSpin();

            saldoPendienteRef.current = null;
            sincronizarSaldoRef.current(respuesta.saldoActual);

            setLineasGanadoras(respuesta.lineasGanadoras);
            setGirosGratisRestantes(respuesta.girosGratisRestantes);
            setApuestaBase(respuesta.apuestaBase);

            if (respuesta.girosGratisRestantes > 0 && respuesta.apuestaBase > 0) {
              setApuesta(respuesta.apuestaBase);
            }

            girandoRef.current = false;
            setGirando(false);

            const apuestaRef =
              respuesta.apuesta > 0 ? respuesta.apuesta : apuestaAEnviar;

            if (respuesta.girosGratisGanados > 0) {
              sonidosRef.current.playBonus();
            } else if (respuesta.premioTotal > 0) {
              if (respuesta.premioTotal >= apuestaRef * 5) {
                sonidosRef.current.playWinBig();
              } else {
                sonidosRef.current.playWinSmall();
              }
            }

            if (respuesta.girosGratisGanados > 0) {
              setMensaje(
                respuesta.premioTotal > 0
                  ? `¡BONUS! +${respuesta.girosGratisGanados} giros gratis y $${respuesta.premioTotal.toFixed(2)}`
                  : `¡BONUS! +${respuesta.girosGratisGanados} giros gratis`,
              );
            } else if (respuesta.premioTotal > 0) {
              setMensaje(`¡Ganaste $${respuesta.premioTotal.toFixed(2)}!`);
            } else if (respuesta.girosGratisRestantes > 0) {
              setMensaje(
                `Sin premio. Te quedan ${respuesta.girosGratisRestantes} giros gratis.`,
              );
            } else {
              setMensaje("Sin premio esta vez. ¡Seguí probando!");
            }
          }
        }, tiempoFrenado);

        timeoutsRef.current.push(timeout);
      }
    } catch (error) {
      limpiarTimers();
      sonidosRef.current.stopSpin();

      if (!montadoRef.current || juegoIdActivoRef.current !== juego.id) return;

      const parsed = extraerErrorApi(error, "No se pudo completar la tirada.");
      girandoRef.current = false;
      setGirando(false);
      setErrorTirada(parsed);
      setMensaje(parsed.mensaje);

      if (
        isAxiosError(error) &&
        (error.response?.status === 400 ||
          error.response?.status === 409 ||
          error.response?.status === 422)
      ) {
        void sincronizarPerfil();
      }
    }
  };

  return {
    juego,
    isLoadingJuego,
    errorJuego,
    errorTirada,
    saldo,
    grilla,
    apuesta,
    apuestaBase,
    girando,
    lineasGanadoras,
    mensaje,
    girosGratisRestantes,
    cambiarApuesta,
    girar,
    recargarJuego: cargarJuego,
  };
};
