import {
  obtenerHistorialAction,
  obtenerMovimientosAction,
} from "@/core/actions/usuario.actions";
import type {
  HistorialTirada,
  MovimientoSaldo,
  ProblemDetailsResponse,
  TipoMovimientoSaldo,
} from "@/infrastructure/interfaces";
import { useAuth } from "@/presentation/hooks/AuthContext";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import { isAxiosError } from "axios";
import { useFocusEffect } from "expo-router";
import { type ComponentProps, useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type VistaHistorial = "tiradas" | "movimientos";
type IoniconsName = ComponentProps<typeof Ionicons>["name"];

const LIMITE_POR_PAGINA = 20;

const parseApiError = (error: unknown, fallback: string): string => {
  if (isAxiosError<ProblemDetailsResponse>(error)) {
    if (!error.response) {
      return "No se pudo conectar con el servidor. Verificá tu conexión.";
    }
    return error.response.data?.detail || error.response.data?.title || fallback;
  }

  return error instanceof Error ? error.message : fallback;
};

const formatearFechaUtc = (isoDate: string): string => {
  const fecha = new Date(isoDate);
  if (Number.isNaN(fecha.getTime())) return isoDate;

  return fecha.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatearMonto = (monto: number): string => `$${monto.toFixed(2)}`;

interface MetaMovimiento {
  etiqueta: string;
  icono: IoniconsName;
  color: string;
}

const obtenerMetaMovimiento = (tipo: TipoMovimientoSaldo): MetaMovimiento => {
  switch (tipo) {
    case "BonoInicial":
      return {
        etiqueta: "Bono inicial",
        icono: "sparkles-outline",
        color: colores.dorado,
      };
    case "Bono12h":
      return {
        etiqueta: "Bono 12h",
        icono: "gift-outline",
        color: colores.dorado,
      };
    case "Premio":
      return {
        etiqueta: "Premio",
        icono: "trophy-outline",
        color: colores.exito,
      };
    case "Apuesta":
      return {
        etiqueta: "Apuesta",
        icono: "game-controller-outline",
        color: colores.error,
      };
    case "AjusteAdmin":
      return {
        etiqueta: "Ajuste admin",
        icono: "shield-checkmark-outline",
        color: colores.dorado,
      };
    default:
      return {
        etiqueta: tipo,
        icono: "swap-horizontal-outline",
        color: colores.tenue,
      };
  }
};

const HistorialScreen = () => {
  const { status } = useAuth();
  const [vistaActiva, setVistaActiva] = useState<VistaHistorial>("tiradas");

  // Estado paginado de tiradas
  const [tiradas, setTiradas] = useState<HistorialTirada[]>([]);
  const [totalTiradas, setTotalTiradas] = useState<number>(0);
  const [isLoadingTiradas, setIsLoadingTiradas] = useState<boolean>(true);
  const [isRefreshingTiradas, setIsRefreshingTiradas] =
    useState<boolean>(false);
  const [isLoadingMoreTiradas, setIsLoadingMoreTiradas] =
    useState<boolean>(false);
  const [errorTiradas, setErrorTiradas] = useState<string | null>(null);
  const [errorMoreTiradas, setErrorMoreTiradas] = useState<string | null>(null);

  const tiradasRef = useRef<HistorialTirada[]>([]);
  tiradasRef.current = tiradas;
  const isFetchingTiradasRef = useRef<boolean>(false);

  // Estado paginado de movimientos
  const [movimientos, setMovimientos] = useState<MovimientoSaldo[]>([]);
  const [totalMovimientos, setTotalMovimientos] = useState<number>(0);
  const [isLoadingMovimientos, setIsLoadingMovimientos] =
    useState<boolean>(false);
  const [isRefreshingMovimientos, setIsRefreshingMovimientos] =
    useState<boolean>(false);
  const [isLoadingMoreMovimientos, setIsLoadingMoreMovimientos] =
    useState<boolean>(false);
  const [errorMovimientos, setErrorMovimientos] = useState<string | null>(null);
  const [errorMoreMovimientos, setErrorMoreMovimientos] = useState<
    string | null
  >(null);

  const movimientosRef = useRef<MovimientoSaldo[]>([]);
  movimientosRef.current = movimientos;
  const isFetchingMovimientosRef = useRef<boolean>(false);

  const hasMoreTiradas = tiradas.length < totalTiradas;
  const hasMoreMovimientos = movimientos.length < totalMovimientos;

  const cargarPrimeraPaginaTiradas = useCallback(
    async (opciones?: { pullToRefresh?: boolean; silencioso?: boolean }) => {
      if (isFetchingTiradasRef.current) return;

      const { pullToRefresh = false, silencioso = false } = opciones ?? {};
      isFetchingTiradasRef.current = true;
      setErrorTiradas(null);
      setErrorMoreTiradas(null);

      if (pullToRefresh) {
        setIsRefreshingTiradas(true);
      } else if (!silencioso) {
        setIsLoadingTiradas(true);
      }

      try {
        const res = await obtenerHistorialAction({
          limite: LIMITE_POR_PAGINA,
          offset: 0,
        });
        setTiradas(res.items);
        setTotalTiradas(res.total);
      } catch (err) {
        setErrorTiradas(
          parseApiError(err, "No se pudo cargar el historial de tiradas."),
        );
      } finally {
        isFetchingTiradasRef.current = false;
        setIsLoadingTiradas(false);
        setIsRefreshingTiradas(false);
      }
    },
    [],
  );

  const cargarMasTiradas = useCallback(async () => {
    if (
      isFetchingTiradasRef.current ||
      isLoadingTiradas ||
      isRefreshingTiradas ||
      !hasMoreTiradas
    ) {
      return;
    }

    isFetchingTiradasRef.current = true;
    setIsLoadingMoreTiradas(true);
    setErrorMoreTiradas(null);

    try {
      const offsetActual = tiradasRef.current.length;
      const res = await obtenerHistorialAction({
        limite: LIMITE_POR_PAGINA,
        offset: offsetActual,
      });

      setTotalTiradas(res.total);
      setTiradas((prev) => {
        const idsExistentes = new Set(prev.map((t) => t.id));
        const nuevos = res.items.filter((t) => !idsExistentes.has(t.id));
        return [...prev, ...nuevos];
      });
    } catch (err) {
      setErrorMoreTiradas(
        parseApiError(err, "No se pudieron cargar más tiradas."),
      );
    } finally {
      isFetchingTiradasRef.current = false;
      setIsLoadingMoreTiradas(false);
    }
  }, [hasMoreTiradas, isLoadingTiradas, isRefreshingTiradas]);

  const cargarPrimeraPaginaMovimientos = useCallback(
    async (opciones?: { pullToRefresh?: boolean; silencioso?: boolean }) => {
      if (isFetchingMovimientosRef.current) return;

      const { pullToRefresh = false, silencioso = false } = opciones ?? {};
      isFetchingMovimientosRef.current = true;
      setErrorMovimientos(null);
      setErrorMoreMovimientos(null);

      if (pullToRefresh) {
        setIsRefreshingMovimientos(true);
      } else if (!silencioso) {
        setIsLoadingMovimientos(true);
      }

      try {
        const res = await obtenerMovimientosAction({
          limite: LIMITE_POR_PAGINA,
          offset: 0,
        });
        setMovimientos(res.items);
        setTotalMovimientos(res.total);
      } catch (err) {
        setErrorMovimientos(
          parseApiError(err, "No se pudieron cargar los movimientos de saldo."),
        );
      } finally {
        isFetchingMovimientosRef.current = false;
        setIsLoadingMovimientos(false);
        setIsRefreshingMovimientos(false);
      }
    },
    [],
  );

  const cargarMasMovimientos = useCallback(async () => {
    if (
      isFetchingMovimientosRef.current ||
      isLoadingMovimientos ||
      isRefreshingMovimientos ||
      !hasMoreMovimientos
    ) {
      return;
    }

    isFetchingMovimientosRef.current = true;
    setIsLoadingMoreMovimientos(true);
    setErrorMoreMovimientos(null);

    try {
      const offsetActual = movimientosRef.current.length;
      const res = await obtenerMovimientosAction({
        limite: LIMITE_POR_PAGINA,
        offset: offsetActual,
      });

      setTotalMovimientos(res.total);
      setMovimientos((prev) => {
        const idsExistentes = new Set(prev.map((m) => m.id));
        const nuevos = res.items.filter((m) => !idsExistentes.has(m.id));
        return [...prev, ...nuevos];
      });
    } catch (err) {
      setErrorMoreMovimientos(
        parseApiError(err, "No se pudieron cargar más movimientos."),
      );
    } finally {
      isFetchingMovimientosRef.current = false;
      setIsLoadingMoreMovimientos(false);
    }
  }, [hasMoreMovimientos, isLoadingMovimientos, isRefreshingMovimientos]);

  useFocusEffect(
    useCallback(() => {
      if (status !== "authenticated") return;

      if (vistaActiva === "tiradas") {
        void cargarPrimeraPaginaTiradas({
          silencioso: tiradasRef.current.length > 0,
        });
      } else {
        void cargarPrimeraPaginaMovimientos({
          silencioso: movimientosRef.current.length > 0,
        });
      }
    }, [
      status,
      vistaActiva,
      cargarPrimeraPaginaTiradas,
      cargarPrimeraPaginaMovimientos,
    ]),
  );

  const mayorPremio = tiradas.reduce(
    (max, item) => (item.premioTotal > max ? item.premioTotal : max),
    0,
  );
  const totalGanado = tiradas.reduce((acc, item) => acc + item.premioTotal, 0);
  const ultimoSaldoMovimiento =
    movimientos.length > 0 ? movimientos[0].saldoPosterior : null;

  return (
    <View className="flex-1 bg-fondo px-4 pt-5">
      {/* Selector Tiradas / Movimientos */}
      <View className="flex-row bg-superficie border border-borde rounded-2xl p-1 mb-5">
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setVistaActiva("tiradas")}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-2 ${
            vistaActiva === "tiradas" ? "bg-dorado" : ""
          }`}
        >
          <Ionicons
            name="receipt-outline"
            size={16}
            color={vistaActiva === "tiradas" ? colores.fondo : colores.tenue}
          />
          <Text
            className={`text-sm font-bold ${
              vistaActiva === "tiradas" ? "text-fondo" : "text-tenue"
            }`}
          >
            Tiradas
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={() => setVistaActiva("movimientos")}
          className={`flex-1 py-2.5 rounded-xl flex-row items-center justify-center gap-2 ${
            vistaActiva === "movimientos" ? "bg-dorado" : ""
          }`}
        >
          <Ionicons
            name="wallet-outline"
            size={16}
            color={
              vistaActiva === "movimientos" ? colores.fondo : colores.tenue
            }
          />
          <Text
            className={`text-sm font-bold ${
              vistaActiva === "movimientos" ? "text-fondo" : "text-tenue"
            }`}
          >
            Movimientos
          </Text>
        </TouchableOpacity>
      </View>

      {vistaActiva === "tiradas" ? (
        isLoadingTiradas && tiradas.length === 0 ? (
          <View className="flex-1 justify-center items-center gap-3 px-6">
            <ActivityIndicator size="large" color={colores.dorado} />
            <Text className="text-tenue text-sm">Cargando historial...</Text>
          </View>
        ) : (
          <View className="flex-1">
            {tiradas.length > 0 ? (
              <View className="flex-row gap-3 mb-5">
                <View className="flex-1 bg-superficie border border-borde rounded-2xl p-3.5 items-center">
                  <Text className="text-tenue text-xs">Tiradas</Text>
                  <Text className="text-texto text-xl font-bold mt-1">
                    {totalTiradas}
                  </Text>
                </View>

                <View className="flex-1 bg-superficie border border-borde rounded-2xl p-3.5 items-center">
                  <Text className="text-tenue text-xs">Mayor premio</Text>
                  <Text className="text-dorado text-xl font-bold mt-1">
                    {formatearMonto(mayorPremio)}
                  </Text>
                </View>

                <View className="flex-1 bg-superficie border border-borde rounded-2xl p-3.5 items-center">
                  <Text className="text-tenue text-xs">Total ganado</Text>
                  <Text className="text-exito text-xl font-bold mt-1">
                    {formatearMonto(totalGanado)}
                  </Text>
                </View>
              </View>
            ) : null}

            {errorTiradas && tiradas.length > 0 ? (
              <View className="bg-superficie border border-borde rounded-xl px-4 py-3 mb-4 flex-row items-center justify-between gap-2">
                <Text className="text-tenue text-xs flex-1">
                  {errorTiradas}
                </Text>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() =>
                    void cargarPrimeraPaginaTiradas({ pullToRefresh: true })
                  }
                >
                  <Text className="text-dorado text-xs font-bold">
                    Reintentar
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}

            <FlatList
              data={tiradas}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
              ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
              onEndReached={() => void cargarMasTiradas()}
              onEndReachedThreshold={0.3}
              refreshControl={
                <RefreshControl
                  refreshing={isRefreshingTiradas}
                  onRefresh={() =>
                    void cargarPrimeraPaginaTiradas({ pullToRefresh: true })
                  }
                  tintColor={colores.dorado}
                  colors={[colores.dorado]}
                />
              }
              ListEmptyComponent={
                errorTiradas ? (
                  <View className="flex-1 justify-center items-center px-6 gap-3">
                    <Ionicons
                      name="alert-circle-outline"
                      size={48}
                      color={colores.error}
                    />
                    <Text className="text-texto text-lg font-bold text-center">
                      No pudimos cargar tu historial
                    </Text>
                    <Text className="text-tenue text-sm text-center">
                      {errorTiradas}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => void cargarPrimeraPaginaTiradas()}
                      className="bg-dorado px-5 py-2.5 rounded-xl mt-1"
                    >
                      <Text className="text-fondo font-bold text-sm">
                        Reintentar
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <View className="flex-1 justify-center items-center px-8">
                    <Ionicons
                      name="receipt-outline"
                      size={56}
                      color={colores.tenue}
                    />
                    <Text className="text-texto text-xl font-bold text-center mt-4">
                      Todavía no hay tiradas
                    </Text>
                    <Text className="text-tenue text-base text-center mt-2">
                      Entrá a cualquiera de las máquinas desde el Lobby y probá
                      tu suerte.
                    </Text>
                  </View>
                )
              }
              ListFooterComponent={
                tiradas.length === 0 ? undefined : isLoadingMoreTiradas ? (
                  <View className="py-5 items-center justify-center flex-row gap-2">
                    <ActivityIndicator size="small" color={colores.dorado} />
                    <Text className="text-tenue text-xs">
                      Cargando más tiradas...
                    </Text>
                  </View>
                ) : errorMoreTiradas ? (
                  <View className="py-4 items-center gap-2">
                    <Text className="text-tenue text-xs text-center">
                      {errorMoreTiradas}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => void cargarMasTiradas()}
                      className="bg-superficie border border-borde px-4 py-2 rounded-xl"
                    >
                      <Text className="text-dorado text-xs font-bold">
                        Reintentar carga
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : !hasMoreTiradas ? (
                  <Text className="text-tenue text-xs text-center py-4">
                    Mostrando {tiradas.length} de {totalTiradas} tiradas
                  </Text>
                ) : undefined
              }
              renderItem={({ item }) => {
                const gano = item.premioTotal > 0;

                return (
                  <View className="bg-superficie border border-borde rounded-xl p-4 flex-row items-center justify-between gap-3">
                    <View className="flex-row items-center gap-3 flex-1">
                      <View className="w-11 h-11 rounded-xl bg-fondo border border-borde items-center justify-center">
                        <Text className="text-2xl">{item.juegoIcono}</Text>
                      </View>

                      <View className="flex-1">
                        <Text
                          className="text-texto font-bold text-base"
                          numberOfLines={1}
                        >
                          {item.juegoNombre}
                        </Text>
                        <Text className="text-tenue text-xs mt-1">
                          {formatearFechaUtc(item.fechaUtc)} ·{" "}
                          {item.fueGiroGratis
                            ? "Giro gratis"
                            : `Apuesta: ${formatearMonto(item.apuesta)}`}
                        </Text>

                        {item.girosGratisGanados > 0 ? (
                          <View className="self-start mt-1.5 px-2 py-0.5 rounded-full bg-fondo border border-borde">
                            <Text
                              className="text-xs font-semibold"
                              style={{ color: colores.exito }}
                            >
                              +{item.girosGratisGanados} giros gratis
                            </Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <View className="items-end">
                      <Text
                        className={`text-base font-bold ${
                          gano
                            ? "text-exito"
                            : item.fueGiroGratis
                              ? "text-tenue"
                              : "text-error"
                        }`}
                      >
                        {gano
                          ? `+${formatearMonto(item.premioTotal)}`
                          : item.fueGiroGratis
                            ? "$0.00"
                            : `-${formatearMonto(item.apuesta)}`}
                      </Text>

                      {item.premioScatter > 0 ? (
                        <Text className="text-dorado text-xs mt-0.5">
                          Scatter +{formatearMonto(item.premioScatter)}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                );
              }}
            />
          </View>
        )
      ) : isLoadingMovimientos && movimientos.length === 0 ? (
        <View className="flex-1 justify-center items-center gap-3 px-6">
          <ActivityIndicator size="large" color={colores.dorado} />
          <Text className="text-tenue text-sm">Cargando movimientos...</Text>
        </View>
      ) : (
        <View className="flex-1">
          {movimientos.length > 0 ? (
            <View className="flex-row gap-3 mb-5">
              <View className="flex-1 bg-superficie border border-borde rounded-2xl p-3.5 items-center">
                <Text className="text-tenue text-xs">Movimientos</Text>
                <Text className="text-texto text-xl font-bold mt-1">
                  {totalMovimientos}
                </Text>
              </View>

              <View className="flex-1 bg-superficie border border-borde rounded-2xl p-3.5 items-center">
                <Text className="text-tenue text-xs">Último saldo</Text>
                <Text className="text-dorado text-xl font-bold mt-1">
                  {ultimoSaldoMovimiento !== null
                    ? formatearMonto(ultimoSaldoMovimiento)
                    : "$0.00"}
                </Text>
              </View>
            </View>
          ) : null}

          {errorMovimientos && movimientos.length > 0 ? (
            <View className="bg-superficie border border-borde rounded-xl px-4 py-3 mb-4 flex-row items-center justify-between gap-2">
              <Text className="text-tenue text-xs flex-1">
                {errorMovimientos}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() =>
                  void cargarPrimeraPaginaMovimientos({ pullToRefresh: true })
                }
              >
                <Text className="text-dorado text-xs font-bold">
                  Reintentar
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          <FlatList
            data={movimientos}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
            ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
            onEndReached={() => void cargarMasMovimientos()}
            onEndReachedThreshold={0.3}
            refreshControl={
              <RefreshControl
                refreshing={isRefreshingMovimientos}
                onRefresh={() =>
                  void cargarPrimeraPaginaMovimientos({ pullToRefresh: true })
                }
                tintColor={colores.dorado}
                colors={[colores.dorado]}
              />
            }
            ListEmptyComponent={
              errorMovimientos ? (
                <View className="flex-1 justify-center items-center px-6 gap-3">
                  <Ionicons
                    name="alert-circle-outline"
                    size={48}
                    color={colores.error}
                  />
                  <Text className="text-texto text-lg font-bold text-center">
                    No pudimos cargar tus movimientos
                  </Text>
                  <Text className="text-tenue text-sm text-center">
                    {errorMovimientos}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => void cargarPrimeraPaginaMovimientos()}
                    className="bg-dorado px-5 py-2.5 rounded-xl mt-1"
                  >
                    <Text className="text-fondo font-bold text-sm">
                      Reintentar
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View className="flex-1 justify-center items-center px-8">
                  <Ionicons
                    name="wallet-outline"
                    size={56}
                    color={colores.tenue}
                  />
                  <Text className="text-texto text-xl font-bold text-center mt-4">
                    Sin movimientos registrados
                  </Text>
                  <Text className="text-tenue text-base text-center mt-2">
                    Acá vas a ver tus bonos, apuestas, premios y cada cambio en
                    tu saldo.
                  </Text>
                </View>
              )
            }
            ListFooterComponent={
              movimientos.length === 0 ? undefined : isLoadingMoreMovimientos ? (
                <View className="py-5 items-center justify-center flex-row gap-2">
                  <ActivityIndicator size="small" color={colores.dorado} />
                  <Text className="text-tenue text-xs">
                    Cargando más movimientos...
                  </Text>
                </View>
              ) : errorMoreMovimientos ? (
                <View className="py-4 items-center gap-2">
                  <Text className="text-tenue text-xs text-center">
                    {errorMoreMovimientos}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => void cargarMasMovimientos()}
                    className="bg-superficie border border-borde px-4 py-2 rounded-xl"
                  >
                    <Text className="text-dorado text-xs font-bold">
                      Reintentar carga
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : !hasMoreMovimientos ? (
                <Text className="text-tenue text-xs text-center py-4">
                  Mostrando {movimientos.length} de {totalMovimientos}{" "}
                  movimientos
                </Text>
              ) : undefined
            }
            renderItem={({ item }) => {
              const meta = obtenerMetaMovimiento(item.tipo);
              const delta = item.saldoPosterior - item.saldoAnterior;
              const montoAbs = Math.abs(item.monto);
              const esEgreso =
                item.monto < 0 ||
                delta < 0 ||
                (item.tipo === "Apuesta" && delta <= 0);
              const esNeutro = montoAbs === 0 && delta === 0;

              return (
                <View className="bg-superficie border border-borde rounded-xl p-4 gap-3">
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-row items-center gap-3 flex-1">
                      <View
                        className="w-10 h-10 rounded-xl items-center justify-center"
                        style={{
                          backgroundColor: `${meta.color}1F`,
                          borderWidth: 1,
                          borderColor: `${meta.color}55`,
                        }}
                      >
                        <Ionicons
                          name={meta.icono}
                          size={20}
                          color={meta.color}
                        />
                      </View>

                      <View className="flex-1">
                        <Text
                          className="text-texto font-bold text-base"
                          numberOfLines={1}
                        >
                          {meta.etiqueta}
                        </Text>
                        <Text className="text-tenue text-xs mt-0.5">
                          {formatearFechaUtc(item.fechaUtc)}
                        </Text>
                      </View>
                    </View>

                    <Text
                      className={`text-base font-bold ${
                        esNeutro
                          ? "text-tenue"
                          : esEgreso
                            ? "text-error"
                            : "text-exito"
                      }`}
                    >
                      {esNeutro
                        ? "$0.00"
                        : `${esEgreso ? "-" : "+"}${formatearMonto(montoAbs)}`}
                    </Text>
                  </View>

                  {item.descripcion ? (
                    <Text className="text-tenue text-xs">
                      {item.descripcion}
                    </Text>
                  ) : null}

                  <View className="pt-2.5 border-t border-borde flex-row items-center justify-between">
                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-tenue text-xs">Antes:</Text>
                      <Text className="text-texto text-xs font-semibold">
                        {formatearMonto(item.saldoAnterior)}
                      </Text>
                    </View>

                    <Ionicons
                      name="arrow-forward"
                      size={14}
                      color={colores.tenue}
                    />

                    <View className="flex-row items-center gap-1.5">
                      <Text className="text-tenue text-xs">Después:</Text>
                      <Text className="text-dorado text-xs font-bold">
                        {formatearMonto(item.saldoPosterior)}
                      </Text>
                    </View>
                  </View>
                </View>
              );
            }}
          />
        </View>
      )}
    </View>
  );
};

export default HistorialScreen;
