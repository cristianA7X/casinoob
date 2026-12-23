import { useSlotMachine } from "@/presentation/hooks/useSlotMachine";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { useMemo } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const SlotScreen = () => {
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const juegoId = Array.isArray(id) ? id[0] : id;

  const {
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
    recargarJuego,
  } = useSlotMachine(juegoId);

  const celdasGanadoras = useMemo(() => {
    const set = new Set<string>();
    lineasGanadoras.forEach((linea) => {
      linea.positions.forEach((pos) => {
        set.add(`${pos.row}-${pos.reel}`);
      });
    });
    return set;
  }, [lineasGanadoras]);

  if (isLoadingJuego) {
    return (
      <>
        <Stack.Screen options={{ title: "Cargando máquina..." }} />
        <View className="flex-1 bg-fondo items-center justify-center px-6">
          <ActivityIndicator size="large" color="#F5B82E" />
          <Text className="text-tenue text-sm mt-3">
            Cargando configuración de la máquina...
          </Text>
        </View>
      </>
    );
  }

  if (errorJuego || !juego) {
    return (
      <>
        <Stack.Screen options={{ title: "Error" }} />
        <View className="flex-1 bg-fondo items-center justify-center px-6">
          <Text className="text-red-400 text-base font-bold text-center mb-2">
            No se pudo cargar la máquina
          </Text>
          <Text className="text-tenue text-sm text-center mb-5">
            {errorJuego ?? "La máquina solicitada no está disponible."}
          </Text>
          <View className="flex-row gap-3">
            <Pressable
              onPress={() => void recargarJuego()}
              className="bg-magenta px-5 py-3 rounded-xl active:opacity-80"
            >
              <Text className="text-white font-bold">Reintentar</Text>
            </Pressable>
            <Pressable
              onPress={() => router.back()}
              className="bg-superficie border border-borde px-5 py-3 rounded-xl active:opacity-80"
            >
              <Text className="text-texto font-semibold">Volver</Text>
            </Pressable>
          </View>
        </View>
      </>
    );
  }

  const esCompacta = juego.reels >= 5;
  const hayGirosGratis = girosGratisRestantes > 0;
  const apuestaVisible =
    hayGirosGratis && apuestaBase > 0 ? apuestaBase : apuesta;

  const puedeBajarApuesta =
    !girando &&
    !hayGirosGratis &&
    apuesta - juego.pasoApuesta >= juego.apuestaMin;
  const puedeSubirApuesta =
    !girando &&
    !hayGirosGratis &&
    apuesta + juego.pasoApuesta <= juego.apuestaMax;

  const tituloError =
    errorTirada?.codigo === "SALDO_INSUFICIENTE"
      ? "Saldo insuficiente"
      : errorTirada?.codigo === "REGLA_NEGOCIO"
        ? "Regla de negocio"
        : "Error en la tirada";

  const estilosError =
    errorTirada?.codigo === "REGLA_NEGOCIO"
      ? "bg-amber-500/15 border-amber-500"
      : "bg-red-500/15 border-red-500";

  const colorTituloError =
    errorTirada?.codigo === "REGLA_NEGOCIO"
      ? "text-amber-300"
      : "text-red-400";

  return (
    <>
      <Stack.Screen options={{ title: `${juego.icono} ${juego.nombre}` }} />

      <ScrollView
        className="flex-1 bg-fondo px-4 pt-4"
        contentContainerStyle={{ paddingBottom: 32 }}
      >
        {/* Saldo, giros gratis restantes y apuesta base */}
        <View className="flex-row items-center justify-between bg-superficie border border-borde rounded-2xl px-4 py-3 mb-4">
          <View>
            <Text className="text-tenue text-xs">Saldo</Text>
            <Text className="text-dorado text-2xl font-bold">
              ${saldo.toFixed(2)}
            </Text>
          </View>

          {hayGirosGratis && (
            <View className="bg-exito/20 border border-exito px-3 py-1.5 rounded-xl items-end">
              <Text className="text-exito font-bold text-sm">
                Giros Gratis: {girosGratisRestantes}
              </Text>
              {apuestaBase > 0 && (
                <Text className="text-exito/90 text-xs font-semibold">
                  Apuesta base: ${apuestaBase.toFixed(2)}
                </Text>
              )}
            </View>
          )}
        </View>

        {/* Feedback de error (SALDO_INSUFICIENTE / REGLA_NEGOCIO) o estado */}
        {errorTirada ? (
          <View className={`border rounded-xl px-4 py-3 mb-4 ${estilosError}`}>
            <Text
              className={`text-center font-bold text-xs uppercase tracking-wider mb-1 ${colorTituloError}`}
            >
              {tituloError}
            </Text>
            <Text className="text-texto text-center font-semibold text-sm">
              {errorTirada.mensaje}
            </Text>

            {errorTirada.codigo === "SALDO_INSUFICIENTE" && (
              <Pressable
                onPress={() => router.back()}
                className="mt-2.5 self-center bg-superficie border border-borde px-4 py-1.5 rounded-lg active:opacity-80"
              >
                <Text className="text-dorado text-xs font-bold">
                  Ir al Lobby para reclamar bono
                </Text>
              </Pressable>
            )}
          </View>
        ) : (
          <View className="bg-superficie/80 border border-borde rounded-xl px-4 py-3 mb-4">
            <Text className="text-texto text-center font-semibold text-sm">
              {mensaje}
            </Text>
          </View>
        )}

        {/* Grilla de rodillos */}
        <View
          className="bg-superficie rounded-2xl p-3 border-2 mb-5"
          style={{ borderColor: juego.colorAcento }}
        >
          <View className="gap-2">
            {grilla.map((fila, rowIndex) => (
              <View key={`row-${rowIndex}`} className="flex-row gap-2">
                {fila.map((simbolo, reelIndex) => {
                  const esGanadora = celdasGanadoras.has(
                    `${rowIndex}-${reelIndex}`,
                  );

                  return (
                    <View
                      key={`cell-${rowIndex}-${reelIndex}`}
                      className="flex-1 aspect-square rounded-xl items-center justify-center border-2"
                      style={{
                        backgroundColor: esGanadora
                          ? `${simbolo.color}40`
                          : "#131722",
                        borderColor: esGanadora
                          ? "#F5B82E"
                          : simbolo.esWild
                            ? "#E91E63"
                            : simbolo.esScatter
                              ? "#F5B82E"
                              : "#2A314A",
                      }}
                    >
                      <Text className={esCompacta ? "text-3xl" : "text-5xl"}>
                        {simbolo.icono}
                      </Text>

                      {simbolo.esWild && (
                        <Text className="text-[9px] font-bold text-magenta mt-0.5">
                          WILD
                        </Text>
                      )}
                      {simbolo.esScatter && (
                        <Text className="text-[9px] font-bold text-dorado mt-0.5">
                          BONUS
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
          </View>
        </View>

        {/* Control de apuesta con límites del servidor */}
        <View className="bg-superficie border border-borde rounded-2xl p-3 mb-5 px-5">
          <View className="flex-row items-center justify-between">
            <View>
              <Text className="text-tenue text-sm font-semibold">
                {hayGirosGratis ? "Apuesta base" : "Apuesta"}
              </Text>
              <Text className="text-tenue text-[11px] mt-0.5">
                {hayGirosGratis
                  ? "Bloqueada durante giros gratis"
                  : `Mín $${juego.apuestaMin} · Máx $${juego.apuestaMax} · Paso $${juego.pasoApuesta}`}
              </Text>
            </View>

            <View className="flex-row items-center gap-4">
              <Pressable
                onPress={() => cambiarApuesta(-1)}
                disabled={!puedeBajarApuesta}
                className={`w-10 h-10 rounded-full bg-fondo border border-borde items-center justify-center ${
                  puedeBajarApuesta ? "active:opacity-70" : "opacity-35"
                }`}
              >
                <Text className="text-texto text-xl font-bold">-</Text>
              </Pressable>

              <Text className="text-texto font-bold text-lg min-w-[54px] text-center">
                ${apuestaVisible}
              </Text>

              <Pressable
                onPress={() => cambiarApuesta(1)}
                disabled={!puedeSubirApuesta}
                className={`w-10 h-10 rounded-full bg-fondo border border-borde items-center justify-center ${
                  puedeSubirApuesta ? "active:opacity-70" : "opacity-35"
                }`}
              >
                <Text className="text-texto text-xl font-bold">+</Text>
              </Pressable>
            </View>
          </View>
        </View>

        {/* Botón principal de giro */}
        <Pressable
          onPress={() => void girar()}
          disabled={girando}
          className={`rounded-2xl py-4 items-center active:opacity-85 ${
            girando
              ? "bg-borde"
              : hayGirosGratis
                ? "bg-exito"
                : "bg-magenta"
          }`}
        >
          <Text className="text-white text-xl font-bold tracking-wider">
            {girando
              ? "GIRANDO..."
              : hayGirosGratis
                ? `GIRO GRATIS (${girosGratisRestantes})`
                : `GIRAR · $${apuesta}`}
          </Text>
        </Pressable>
      </ScrollView>
    </>
  );
};

export default SlotScreen;
