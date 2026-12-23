import { useCasino } from "@/presentation/hooks/CasinoContext";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const formatearCuentaRegresiva = (ms: number): string => {
  const totalSegundos = Math.max(0, Math.floor(ms / 1000));
  const horas = Math.floor(totalSegundos / 3600);
  const minutos = Math.floor((totalSegundos % 3600) / 60);
  const segundos = totalSegundos % 60;

  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(horas)}:${pad(minutos)}:${pad(segundos)}`;
};

const LobbyScreen = () => {
  const {
    saldo,
    juegos,
    puedeReclamarBono,
    proximoBonoDisponibleUtc,
    isLoadingPerfil,
    isLoadingJuegos,
    isReclamandoBono,
    errorPerfil,
    errorJuegos,
    sincronizarPerfil,
    cargarJuegos,
    reclamarBono,
  } = useCasino();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [ahora, setAhora] = useState(() => Date.now());
  const expiracionSincronizadaRef = useRef<string | null>(null);

  const objetivoBonoMs = proximoBonoDisponibleUtc
    ? new Date(proximoBonoDisponibleUtc).getTime()
    : null;

  const msRestantes =
    !puedeReclamarBono && objetivoBonoMs && !Number.isNaN(objetivoBonoMs)
      ? Math.max(0, objetivoBonoMs - ahora)
      : 0;

  const enCooldown = !puedeReclamarBono && msRestantes > 0;
  const botonBonoDeshabilitado =
    enCooldown || isReclamandoBono || (isLoadingPerfil && !puedeReclamarBono);

  useEffect(() => {
    if (puedeReclamarBono || !proximoBonoDisponibleUtc) {
      expiracionSincronizadaRef.current = null;
      return;
    }

    setAhora(Date.now());
    const interval = setInterval(() => {
      setAhora(Date.now());
    }, 1000);

    return () => clearInterval(interval);
  }, [puedeReclamarBono, proximoBonoDisponibleUtc]);

  useEffect(() => {
    if (
      !puedeReclamarBono &&
      proximoBonoDisponibleUtc &&
      msRestantes === 0 &&
      expiracionSincronizadaRef.current !== proximoBonoDisponibleUtc
    ) {
      expiracionSincronizadaRef.current = proximoBonoDisponibleUtc;
      void sincronizarPerfil();
    }
  }, [
    puedeReclamarBono,
    proximoBonoDisponibleUtc,
    msRestantes,
    sincronizarPerfil,
  ]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([sincronizarPerfil(), cargarJuegos()]);
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <ScrollView
      className="flex-1 bg-fondo px-4 pt-5"
      contentContainerStyle={{ paddingBottom: 32, flexGrow: 1 }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={colores.dorado}
          colors={[colores.dorado]}
        />
      }
    >
      {/* Tarjeta de saldo y bono */}
      <View className="bg-superficie border border-borde rounded-2xl p-5 mb-6">
        <View className="flex-row items-center justify-between gap-3">
          <View className="flex-1">
            <Text className="text-tenue text-sm font-medium">
              Saldo disponible
            </Text>
            {isLoadingPerfil && saldo === 0 ? (
              <ActivityIndicator
                size="small"
                color={colores.dorado}
                style={{ alignSelf: "flex-start", marginTop: 10 }}
              />
            ) : (
              <Text className="text-dorado text-3xl font-bold mt-1">
                ${saldo.toFixed(2)}
              </Text>
            )}
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => void reclamarBono()}
            disabled={botonBonoDeshabilitado}
            className={`px-4 py-3 rounded-xl flex-row items-center gap-2 ${
              enCooldown
                ? "bg-fondo border border-borde"
                : "bg-dorado"
            }`}
            style={
              isReclamandoBono || (isLoadingPerfil && !puedeReclamarBono)
                ? { opacity: 0.7 }
                : undefined
            }
          >
            {isReclamandoBono ? (
              <ActivityIndicator size="small" color={colores.fondo} />
            ) : enCooldown ? (
              <>
                <Ionicons
                  name="time-outline"
                  size={18}
                  color={colores.tenue}
                />
                <Text className="text-tenue font-bold text-sm">
                  {formatearCuentaRegresiva(msRestantes)}
                </Text>
              </>
            ) : (
              <>
                <Ionicons
                  name="gift-outline"
                  size={18}
                  color={colores.fondo}
                />
                <Text className="text-fondo font-bold text-sm">Bono +$50</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {errorPerfil ? (
          <View className="mt-3 pt-3 border-t border-borde flex-row items-center justify-between gap-2">
            <Text className="text-tenue text-xs flex-1">{errorPerfil}</Text>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => void sincronizarPerfil()}
            >
              <Text className="text-dorado text-xs font-bold">Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {/* Título de sección */}
      <Text className="text-texto text-xl font-bold mb-1">Elegí tu máquina</Text>
      <Text className="text-tenue text-sm mb-4">
        Tocá cualquiera de los slots disponibles para empezar a girar.
      </Text>

      {/* Estado de carga inicial del catálogo */}
      {isLoadingJuegos && juegos.length === 0 ? (
        <View className="py-16 items-center justify-center gap-3">
          <ActivityIndicator size="large" color={colores.dorado} />
          <Text className="text-tenue text-sm">Cargando máquinas...</Text>
        </View>
      ) : errorJuegos && juegos.length === 0 ? (
        /* Estado de error del catálogo */
        <View className="bg-superficie border border-borde rounded-2xl p-6 items-center gap-3">
          <Ionicons
            name="alert-circle-outline"
            size={36}
            color={colores.error}
          />
          <Text className="text-texto text-base font-bold text-center">
            No pudimos cargar las máquinas
          </Text>
          <Text className="text-tenue text-sm text-center">{errorJuegos}</Text>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => void cargarJuegos()}
            className="bg-dorado px-5 py-2.5 rounded-xl mt-1"
          >
            <Text className="text-fondo font-bold text-sm">Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : juegos.length === 0 ? (
        /* Estado vacío */
        <View className="bg-superficie border border-borde rounded-2xl p-6 items-center gap-2">
          <Ionicons
            name="game-controller-outline"
            size={36}
            color={colores.tenue}
          />
          <Text className="text-texto text-base font-bold">
            Sin máquinas disponibles
          </Text>
          <Text className="text-tenue text-sm text-center">
            Deslizá hacia abajo para actualizar el catálogo.
          </Text>
        </View>
      ) : (
        /* Lista de máquinas desde la API */
        <View className="gap-4">
          {juegos.map((juego) => {
            const girosGratis = juego.girosGratisRestantes ?? 0;

            return (
              <TouchableOpacity
                key={juego.id}
                activeOpacity={0.85}
                onPress={() => router.push(`/slot/${juego.id}`)}
                className="bg-superficie border border-borde rounded-2xl p-4 flex-row items-center"
              >
                <View
                  className="w-16 h-16 rounded-2xl items-center justify-center mr-4"
                  style={{
                    backgroundColor: `${juego.colorAcento || colores.dorado}25`,
                  }}
                >
                  <Text className="text-4xl">{juego.icono}</Text>
                </View>

                <View className="flex-1">
                  <View className="flex-row items-center justify-between gap-2">
                    <Text
                      className="text-texto text-lg font-bold flex-1"
                      numberOfLines={1}
                    >
                      {juego.nombre}
                    </Text>
                    <View className="bg-fondo px-2.5 py-1 rounded-full border border-borde">
                      <Text className="text-dorado text-xs font-semibold">
                        {juego.reels}x{juego.rows}
                      </Text>
                    </View>
                  </View>

                  <Text className="text-tenue text-sm mt-1">
                    {juego.descripcion}
                  </Text>

                  {girosGratis > 0 ? (
                    <View
                      className="self-start mt-2 px-2.5 py-1 rounded-full flex-row items-center gap-1.5"
                      style={{
                        backgroundColor: "rgba(46, 204, 113, 0.14)",
                        borderWidth: 1,
                        borderColor: "rgba(46, 204, 113, 0.45)",
                      }}
                    >
                      <Ionicons
                        name="sparkles-outline"
                        size={13}
                        color={colores.exito}
                      />
                      <Text
                        className="text-xs font-bold"
                        style={{ color: colores.exito }}
                      >
                        {girosGratis}{" "}
                        {girosGratis === 1 ? "giro gratis" : "giros gratis"}
                      </Text>
                    </View>
                  ) : null}
                </View>

                <Ionicons
                  name="chevron-forward"
                  size={22}
                  color={colores.tenue}
                  style={{ marginLeft: 8 }}
                />
              </TouchableOpacity>
            );
          })}
        </View>
      )}
    </ScrollView>
  );
};

export default LobbyScreen;
