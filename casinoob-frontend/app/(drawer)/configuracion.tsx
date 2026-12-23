import { useAuth } from "@/presentation/hooks/AuthContext";
import { useCasino } from "@/presentation/hooks/CasinoContext";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  RefreshControl,
  ScrollView,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const formatearMonto = (monto: number): string =>
  `$${monto.toLocaleString("es-AR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const formatearFechaUtc = (isoDate: string | null | undefined): string => {
  if (!isoDate) return "Sin registro";
  const fecha = new Date(isoDate);
  if (Number.isNaN(fecha.getTime())) return "Sin registro";

  return fecha.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const ConfiguracionScreen = () => {
  const { user, logout } = useAuth();
  const {
    perfil,
    saldo,
    sonidoActivo,
    puedeReclamarBono,
    proximoBonoDisponibleUtc,
    isLoadingPerfil,
    errorPerfil,
    sincronizarPerfil,
    toggleSonido,
  } = useCasino();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const nombreUsuario = perfil?.nombreUsuario ?? user?.nombreUsuario ?? "Jugador";
  const email = perfil?.email ?? user?.email ?? "Sin email";
  const rol = perfil?.rol ?? user?.rol ?? "Jugador";
  const inicial = nombreUsuario.trim().charAt(0).toUpperCase() || "J";

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await sincronizarPerfil();
    } finally {
      setIsRefreshing(false);
    }
  };

  const confirmarCerrarSesion = () => {
    if (isLoggingOut) return;

    Alert.alert(
      "Cerrar sesión",
      "¿Querés cerrar tu sesión actual en este dispositivo?",
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Cerrar sesión",
          style: "destructive",
          onPress: () => {
            void (async () => {
              setIsLoggingOut(true);
              try {
                await logout();
              } finally {
                setIsLoggingOut(false);
              }
            })();
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      className="flex-1 bg-fondo px-4 pt-5"
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={
        <RefreshControl
          refreshing={isRefreshing}
          onRefresh={handleRefresh}
          tintColor={colores.dorado}
          colors={[colores.dorado]}
        />
      }
    >
      {/* Cuenta real */}
      <Text className="text-texto text-xl font-bold mb-1">Configuración</Text>
      <Text className="text-tenue text-sm mb-5">
        Datos de tu cuenta sincronizados con el servidor y preferencias locales.
      </Text>

      <View className="bg-superficie border border-borde rounded-2xl p-4 mb-5">
        <View className="flex-row items-center gap-3 pb-4 border-b border-borde">
          <View
            className="w-12 h-12 rounded-full items-center justify-center bg-fondo"
            style={{ borderWidth: 1.5, borderColor: colores.dorado }}
          >
            <Text className="text-dorado text-lg font-bold">{inicial}</Text>
          </View>

          <View className="flex-1">
            <Text className="text-texto text-base font-bold" numberOfLines={1}>
              {nombreUsuario}
            </Text>
            <Text className="text-tenue text-xs mt-0.5" numberOfLines={1}>
              {email}
            </Text>
          </View>

          <View className="bg-fondo border border-borde rounded-full px-3 py-1">
            <Text className="text-dorado text-xs font-semibold">{rol}</Text>
          </View>
        </View>

        <View className="pt-3 gap-2.5">
          <View className="flex-row items-center justify-between">
            <Text className="text-tenue text-sm">Saldo en servidor</Text>
            {isLoadingPerfil && !perfil ? (
              <ActivityIndicator size="small" color={colores.dorado} />
            ) : (
              <Text className="text-dorado text-sm font-bold">
                {formatearMonto(saldo)}
              </Text>
            )}
          </View>

          <View className="flex-row items-center justify-between">
            <Text className="text-tenue text-sm">Bono de 12 horas</Text>
            <Text
              className="text-sm font-semibold"
              style={{
                color: puedeReclamarBono ? colores.exito : colores.tenue,
              }}
            >
              {puedeReclamarBono ? "Disponible" : "En espera"}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <Text className="text-tenue text-sm">Próximo bono</Text>
            <Text className="text-texto text-xs font-medium">
              {puedeReclamarBono
                ? "Ahora mismo"
                : formatearFechaUtc(proximoBonoDisponibleUtc)}
            </Text>
          </View>

          <View className="flex-row items-center justify-between">
            <Text className="text-tenue text-sm">Alta de cuenta</Text>
            <Text className="text-texto text-xs font-medium">
              {formatearFechaUtc(perfil?.creadoEnUtc)}
            </Text>
          </View>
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

      {/* Preferencias locales */}
      <Text className="text-tenue text-xs font-bold uppercase tracking-wider mb-2 px-1">
        Preferencias del dispositivo
      </Text>

      <View className="bg-superficie border border-borde rounded-2xl px-4 py-3.5 mb-5 flex-row items-center justify-between">
        <View className="flex-row items-center gap-3 flex-1 pr-3">
          <Ionicons
            name={sonidoActivo ? "volume-high-outline" : "volume-mute-outline"}
            size={22}
            color={colores.dorado}
          />
          <View className="flex-1">
            <Text className="text-texto text-sm font-bold">
              Efectos de sonido
            </Text>
            <Text className="text-tenue text-xs mt-0.5">
              Audio de rodillos, premios y botones en este equipo.
            </Text>
          </View>
        </View>

        <Switch
          value={sonidoActivo}
          onValueChange={toggleSonido}
          trackColor={{ false: colores.borde, true: colores.dorado }}
          thumbColor={colores.texto}
        />
      </View>

      {/* Sincronización y sesión */}
      <View className="gap-3">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => void handleRefresh()}
          disabled={isRefreshing || isLoadingPerfil}
          className="bg-superficie border border-borde rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-2"
          style={
            isRefreshing || isLoadingPerfil ? { opacity: 0.7 } : undefined
          }
        >
          <Ionicons name="refresh-outline" size={18} color={colores.dorado} />
          <Text className="text-dorado font-bold text-sm">
            {isRefreshing ? "Sincronizando..." : "Sincronizar perfil"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={confirmarCerrarSesion}
          disabled={isLoggingOut}
          className="rounded-xl py-3.5 px-4 flex-row items-center justify-center gap-2"
          style={{
            backgroundColor: "rgba(231, 76, 60, 0.12)",
            borderWidth: 1,
            borderColor: colores.error,
            opacity: isLoggingOut ? 0.7 : 1,
          }}
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color={colores.error} />
          ) : (
            <Ionicons
              name="log-out-outline"
              size={18}
              color={colores.error}
            />
          )}
          <Text className="font-bold text-sm" style={{ color: colores.error }}>
            {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
};

export default ConfiguracionScreen;
