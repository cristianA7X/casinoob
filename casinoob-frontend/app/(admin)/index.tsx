import { listarUsuariosAction } from "@/core/actions/admin.actions";
import type {
  AjusteFichasResponse,
  ProblemDetailsResponse,
  UsuarioAdmin,
} from "@/infrastructure/interfaces";
import { AjustarFichasModal } from "@/presentation/components/admin/AjustarFichasModal";
import { ConfirmarEstadoModal } from "@/presentation/components/admin/ConfirmarEstadoModal";
import { useAuth } from "@/presentation/hooks/AuthContext";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import { isAxiosError } from "axios";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

const PAGE_SIZE = 20;
const SEARCH_DEBOUNCE_MS = 400;

const formatearSaldo = (monto: number): string =>
  `$${monto.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const formatearFecha = (isoDate: string): string => {
  const fecha = new Date(isoDate);
  if (Number.isNaN(fecha.getTime())) return "-";

  return fecha.toLocaleDateString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const obtenerMensajeError = (error: unknown): string => {
  if (isAxiosError<ProblemDetailsResponse>(error)) {
    if (!error.response) {
      return "No se pudo conectar con el servidor. Verificá tu conexión.";
    }

    const status = error.response.status;
    const detail = error.response.data?.detail;

    if (detail) return detail;
    if (status === 403) {
      return "No tenés permisos de administrador para consultar usuarios.";
    }
    if (status === 401) {
      return "Tu sesión expiró. Volvé a iniciar sesión.";
    }

    return "Ocurrió un error al cargar el listado de usuarios.";
  }

  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado al cargar los usuarios.";
};

export default function AdminUsuariosScreen() {
  const { user: adminActual, updateUser } = useAuth();

  const [usuarios, setUsuarios] = useState<UsuarioAdmin[]>([]);
  const [total, setTotal] = useState(0);
  const [busqueda, setBusqueda] = useState("");
  const [busquedaAplicada, setBusquedaAplicada] = useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const [usuarioParaAjuste, setUsuarioParaAjuste] =
    useState<UsuarioAdmin | null>(null);
  const [usuarioParaEstado, setUsuarioParaEstado] =
    useState<UsuarioAdmin | null>(null);

  const requestIdRef = useRef(0);

  const cargarUsuarios = useCallback(
    async (
      query: string,
      offset: number,
      mode: "initial" | "refresh" | "more"
    ) => {
      const requestId = ++requestIdRef.current;

      if (mode === "initial") setIsLoading(true);
      if (mode === "refresh") setIsRefreshing(true);
      if (mode === "more") setIsLoadingMore(true);
      setErrorMessage(null);

      try {
        const response = await listarUsuariosAction({
          busqueda: query,
          limite: PAGE_SIZE,
          offset,
        });

        if (requestId !== requestIdRef.current) return;

        setTotal(response.total);
        setUsuarios((prev) =>
          mode === "more" ? [...prev, ...response.items] : response.items
        );
      } catch (error) {
        if (requestId !== requestIdRef.current) return;
        setErrorMessage(obtenerMensajeError(error));
      } finally {
        if (requestId === requestIdRef.current) {
          setIsLoading(false);
          setIsRefreshing(false);
          setIsLoadingMore(false);
        }
      }
    },
    []
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      setBusquedaAplicada(busqueda.trim());
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [busqueda]);

  useEffect(() => {
    void cargarUsuarios(busquedaAplicada, 0, "initial");
  }, [busquedaAplicada, cargarUsuarios]);

  const handleRefresh = () => {
    void cargarUsuarios(busquedaAplicada, 0, "refresh");
  };

  const handleLoadMore = () => {
    if (isLoading || isRefreshing || isLoadingMore) return;
    if (usuarios.length >= total) return;

    void cargarUsuarios(busquedaAplicada, usuarios.length, "more");
  };

  const handleSearchSubmit = () => {
    const trimmed = busqueda.trim();
    if (trimmed === busquedaAplicada) {
      void cargarUsuarios(trimmed, 0, "refresh");
    } else {
      setBusquedaAplicada(trimmed);
    }
  };

  const handleClearSearch = () => {
    setBusqueda("");
    setBusquedaAplicada("");
  };

  const handleAjusteExitoso = (ajuste: AjusteFichasResponse) => {
    setUsuarios((prev) =>
      prev.map((u) =>
        u.id === ajuste.usuarioId ? { ...u, saldo: ajuste.saldoActual } : u
      )
    );

    if (adminActual?.id === ajuste.usuarioId) {
      updateUser({ saldo: ajuste.saldoActual });
    }

    const signo = ajuste.monto >= 0 ? "+" : "-";
    const montoAbsoluto = formatearSaldo(Math.abs(ajuste.monto));

    setFeedbackMessage(
      `${signo}${montoAbsoluto} aplicado a ${ajuste.nombreUsuario}. Nuevo saldo: ${formatearSaldo(ajuste.saldoActual)}.`
    );
    setUsuarioParaAjuste(null);
  };

  const handleEstadoActualizado = (usuarioActualizado: UsuarioAdmin) => {
    setUsuarios((prev) =>
      prev.map((u) => (u.id === usuarioActualizado.id ? usuarioActualizado : u))
    );

    setFeedbackMessage(
      usuarioActualizado.activo
        ? `La cuenta de ${usuarioActualizado.nombreUsuario} fue activada.`
        : `La cuenta de ${usuarioActualizado.nombreUsuario} fue desactivada.`
    );
    setUsuarioParaEstado(null);
  };

  const renderUsuario = ({ item }: { item: UsuarioAdmin }) => {
    const esAdminActual = adminActual?.id === item.id;
    const inicial = item.nombreUsuario.trim().charAt(0).toUpperCase() || "U";
    const esRolAdmin = item.rol === "Admin";

    return (
      <View style={[styles.card, !item.activo && styles.cardInactive]}>
        <View style={styles.cardTopRow}>
          <View style={styles.userIdentity}>
            <View
              style={[
                styles.avatar,
                esRolAdmin ? styles.avatarAdmin : styles.avatarPlayer,
              ]}
            >
              <Text
                style={[
                  styles.avatarText,
                  esRolAdmin ? styles.avatarTextAdmin : styles.avatarTextPlayer,
                ]}
              >
                {inicial}
              </Text>
            </View>

            <View style={styles.userTextBlock}>
              <View style={styles.usernameRow}>
                <Text style={styles.username} numberOfLines={1}>
                  {item.nombreUsuario}
                </Text>
                {esAdminActual ? (
                  <View style={styles.selfBadge}>
                    <Text style={styles.selfBadgeText}>Vos</Text>
                  </View>
                ) : null}
              </View>
              <Text style={styles.email} numberOfLines={1}>
                {item.email}
              </Text>
            </View>
          </View>

          <View style={styles.badgesColumn}>
            <View
              style={[
                styles.statusBadge,
                item.activo ? styles.statusActive : styles.statusInactive,
              ]}
            >
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: item.activo
                      ? colores.exito
                      : colores.error,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  { color: item.activo ? colores.exito : colores.error },
                ]}
              >
                {item.activo ? "Activo" : "Inactivo"}
              </Text>
            </View>

            <View
              style={[
                styles.roleBadge,
                esRolAdmin ? styles.roleAdmin : styles.rolePlayer,
              ]}
            >
              <Text
                style={[
                  styles.roleText,
                  { color: esRolAdmin ? colores.dorado : colores.tenue },
                ]}
              >
                {item.rol}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.metricsRow}>
          <View style={styles.metricItem}>
            <Ionicons name="wallet-outline" size={15} color={colores.dorado} />
            <Text style={styles.metricLabel}>Saldo:</Text>
            <Text style={styles.saldoValue}>{formatearSaldo(item.saldo)}</Text>
          </View>

          <View style={styles.metricItem}>
            <Ionicons
              name="calendar-outline"
              size={14}
              color={colores.tenue}
            />
            <Text style={styles.dateText}>
              Alta: {formatearFecha(item.creadoEnUtc)}
            </Text>
          </View>
        </View>

        <View style={styles.cardActionsRow}>
          <TouchableOpacity
            activeOpacity={0.75}
            style={styles.adjustButton}
            onPress={() => {
              setFeedbackMessage(null);
              setUsuarioParaAjuste(item);
            }}
          >
            <Ionicons name="cash-outline" size={16} color={colores.dorado} />
            <Text style={styles.adjustButtonText}>Ajustar fichas</Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.75}
            style={[
              styles.statusActionButton,
              esAdminActual
                ? styles.statusActionDisabled
                : item.activo
                  ? styles.deactivateButton
                  : styles.activateButton,
            ]}
            onPress={() => {
              if (esAdminActual) return;
              setFeedbackMessage(null);
              setUsuarioParaEstado(item);
            }}
            disabled={esAdminActual}
          >
            <Ionicons
              name={
                esAdminActual
                  ? "lock-closed-outline"
                  : item.activo
                    ? "ban-outline"
                    : "checkmark-circle-outline"
              }
              size={16}
              color={
                esAdminActual
                  ? colores.tenue
                  : item.activo
                    ? colores.error
                    : colores.exito
              }
            />
            <Text
              style={[
                styles.statusActionText,
                {
                  color: esAdminActual
                    ? colores.tenue
                    : item.activo
                      ? colores.error
                      : colores.exito,
                },
              ]}
            >
              {esAdminActual
                ? "Tu cuenta"
                : item.activo
                  ? "Desactivar"
                  : "Activar"}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderFooter = () => {
    if (isLoadingMore) {
      return (
        <View style={styles.footerLoader}>
          <ActivityIndicator size="small" color={colores.dorado} />
          <Text style={styles.footerText}>Cargando más usuarios...</Text>
        </View>
      );
    }

    if (usuarios.length > 0 && usuarios.length < total) {
      return (
        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.loadMoreButton}
          onPress={handleLoadMore}
        >
          <Text style={styles.loadMoreText}>
            Cargar más ({usuarios.length} de {total})
          </Text>
        </TouchableOpacity>
      );
    }

    return <View style={styles.footerSpacer} />;
  };

  const renderEmpty = () => {
    if (isLoading) return null;

    return (
      <View style={styles.emptyContainer}>
        <Ionicons
          name={busquedaAplicada ? "search-outline" : "people-outline"}
          size={42}
          color={colores.tenue}
        />
        <Text style={styles.emptyTitle}>
          {busquedaAplicada
            ? "Sin coincidencias"
            : "No hay usuarios registrados"}
        </Text>
        <Text style={styles.emptySubtitle}>
          {busquedaAplicada
            ? `No encontramos usuarios para "${busquedaAplicada}".`
            : "Cuando se registren jugadores aparecerán en este listado."}
        </Text>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.topSection}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryTitle}>Usuarios</Text>
          <View style={styles.totalPill}>
            <Text style={styles.totalPillText}>
              {total} {total === 1 ? "registro" : "registros"}
            </Text>
          </View>
        </View>

        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={18} color={colores.tenue} />
          <TextInput
            style={styles.searchInput}
            value={busqueda}
            onChangeText={setBusqueda}
            placeholder="Buscar por nombre de usuario o email..."
            placeholderTextColor={colores.tenue}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={handleSearchSubmit}
          />
          {busqueda.length > 0 ? (
            <Pressable
              onPress={handleClearSearch}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Limpiar búsqueda"
            >
              <Ionicons name="close-circle" size={18} color={colores.tenue} />
            </Pressable>
          ) : null}
        </View>

        {feedbackMessage ? (
          <View style={styles.successBanner}>
            <Ionicons
              name="checkmark-circle-outline"
              size={18}
              color={colores.exito}
            />
            <Text style={styles.successBannerText}>{feedbackMessage}</Text>
            <Pressable
              onPress={() => setFeedbackMessage(null)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cerrar aviso"
            >
              <Ionicons name="close" size={16} color={colores.tenue} />
            </Pressable>
          </View>
        ) : null}

        {errorMessage ? (
          <View style={styles.errorBanner} accessibilityRole="alert">
            <Text style={styles.errorBannerText}>{errorMessage}</Text>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.retryButton}
              onPress={() => void cargarUsuarios(busquedaAplicada, 0, "initial")}
            >
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colores.dorado} />
          <Text style={styles.loadingText}>Cargando usuarios...</Text>
        </View>
      ) : (
        <FlatList<UsuarioAdmin>
          data={usuarios}
          keyExtractor={(item) => item.id}
          renderItem={renderUsuario}
          contentContainerStyle={styles.listContent}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={renderEmpty}
          ListFooterComponent={renderFooter}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.3}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={colores.dorado}
              colors={[colores.dorado]}
            />
          }
        />
      )}

      <AjustarFichasModal
        visible={usuarioParaAjuste !== null}
        usuario={usuarioParaAjuste}
        onClose={() => setUsuarioParaAjuste(null)}
        onSuccess={handleAjusteExitoso}
      />

      <ConfirmarEstadoModal
        visible={usuarioParaEstado !== null}
        usuario={usuarioParaEstado}
        onClose={() => setUsuarioParaEstado(null)}
        onSuccess={handleEstadoActualizado}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  topSection: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colores.borde,
    backgroundColor: colores.fondo,
  },
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  summaryTitle: {
    color: colores.texto,
    fontSize: 20,
    fontWeight: "700",
  },
  totalPill: {
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  totalPillText: {
    color: colores.dorado,
    fontSize: 12,
    fontWeight: "700",
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    color: colores.texto,
    fontSize: 14,
    paddingVertical: 0,
  },
  successBanner: {
    marginTop: 12,
    backgroundColor: "rgba(46, 204, 113, 0.12)",
    borderWidth: 1,
    borderColor: colores.exito,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  successBannerText: {
    flex: 1,
    color: colores.texto,
    fontSize: 13,
    lineHeight: 18,
  },
  errorBanner: {
    marginTop: 12,
    backgroundColor: "rgba(231, 76, 60, 0.12)",
    borderWidth: 1,
    borderColor: colores.error,
    borderRadius: 10,
    padding: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  errorBannerText: {
    flex: 1,
    color: colores.texto,
    fontSize: 13,
    lineHeight: 18,
  },
  retryButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: colores.error,
  },
  retryButtonText: {
    color: colores.texto,
    fontSize: 12,
    fontWeight: "700",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  loadingText: {
    color: colores.tenue,
    fontSize: 14,
  },
  listContent: {
    padding: 16,
    gap: 12,
    flexGrow: 1,
  },
  card: {
    backgroundColor: colores.superficie,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 14,
  },
  cardInactive: {
    opacity: 0.78,
    borderColor: "rgba(231, 76, 60, 0.45)",
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 10,
    marginBottom: 12,
  },
  userIdentity: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1.5,
  },
  avatarAdmin: {
    backgroundColor: "rgba(245, 184, 46, 0.14)",
    borderColor: colores.dorado,
  },
  avatarPlayer: {
    backgroundColor: colores.fondo,
    borderColor: colores.borde,
  },
  avatarText: {
    fontSize: 16,
    fontWeight: "700",
  },
  avatarTextAdmin: {
    color: colores.dorado,
  },
  avatarTextPlayer: {
    color: colores.texto,
  },
  userTextBlock: {
    flex: 1,
  },
  usernameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  username: {
    color: colores.texto,
    fontSize: 15,
    fontWeight: "700",
    flexShrink: 1,
  },
  selfBadge: {
    backgroundColor: "rgba(245, 184, 46, 0.16)",
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  selfBadgeText: {
    color: colores.dorado,
    fontSize: 10,
    fontWeight: "700",
  },
  email: {
    color: colores.tenue,
    fontSize: 12,
    marginTop: 2,
  },
  badgesColumn: {
    alignItems: "flex-end",
    gap: 6,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusActive: {
    backgroundColor: "rgba(46, 204, 113, 0.12)",
    borderColor: "rgba(46, 204, 113, 0.4)",
  },
  statusInactive: {
    backgroundColor: "rgba(231, 76, 60, 0.12)",
    borderColor: "rgba(231, 76, 60, 0.4)",
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  roleBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  roleAdmin: {
    backgroundColor: "rgba(245, 184, 46, 0.12)",
    borderColor: "rgba(245, 184, 46, 0.4)",
  },
  rolePlayer: {
    backgroundColor: colores.fondo,
    borderColor: colores.borde,
  },
  roleText: {
    fontSize: 11,
    fontWeight: "600",
  },
  metricsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colores.fondo,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  metricItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  metricLabel: {
    color: colores.tenue,
    fontSize: 12,
    fontWeight: "600",
  },
  saldoValue: {
    color: colores.dorado,
    fontSize: 15,
    fontWeight: "700",
  },
  dateText: {
    color: colores.tenue,
    fontSize: 12,
  },
  cardActionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 12,
  },
  adjustButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: "rgba(245, 184, 46, 0.12)",
    borderWidth: 1,
    borderColor: "rgba(245, 184, 46, 0.45)",
  },
  adjustButtonText: {
    color: colores.dorado,
    fontSize: 13,
    fontWeight: "700",
  },
  statusActionButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
  },
  deactivateButton: {
    backgroundColor: "rgba(231, 76, 60, 0.12)",
    borderColor: "rgba(231, 76, 60, 0.45)",
  },
  activateButton: {
    backgroundColor: "rgba(46, 204, 113, 0.12)",
    borderColor: "rgba(46, 204, 113, 0.45)",
  },
  statusActionDisabled: {
    backgroundColor: colores.fondo,
    borderColor: colores.borde,
    opacity: 0.6,
  },
  statusActionText: {
    fontSize: 13,
    fontWeight: "700",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 48,
    paddingHorizontal: 24,
    gap: 8,
  },
  emptyTitle: {
    color: colores.texto,
    fontSize: 16,
    fontWeight: "700",
    marginTop: 4,
  },
  emptySubtitle: {
    color: colores.tenue,
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
  },
  footerLoader: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    paddingVertical: 16,
  },
  footerText: {
    color: colores.tenue,
    fontSize: 13,
  },
  loadMoreButton: {
    alignSelf: "center",
    marginVertical: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colores.superficie,
    borderWidth: 1,
    borderColor: colores.dorado,
  },
  loadMoreText: {
    color: colores.dorado,
    fontSize: 13,
    fontWeight: "700",
  },
  footerSpacer: {
    height: 16,
  },
});
