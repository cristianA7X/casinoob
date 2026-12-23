import { cambiarEstadoUsuarioAction } from "@/core/actions/admin.actions";
import type {
  ProblemDetailsResponse,
  UsuarioAdmin,
} from "@/infrastructure/interfaces";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import { isAxiosError } from "axios";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

interface ConfirmarEstadoModalProps {
  visible: boolean;
  usuario: UsuarioAdmin | null;
  onClose: () => void;
  onSuccess: (usuarioActualizado: UsuarioAdmin) => void;
}

const parseError = (error: unknown): string => {
  if (isAxiosError<ProblemDetailsResponse>(error)) {
    if (!error.response) {
      return "No se pudo conectar con el servidor. Verificá tu conexión e intentá nuevamente.";
    }

    const status = error.response.status;
    const data = error.response.data;

    if (data?.detail) return data.detail;
    if (status === 400) {
      return "No se pudo cambiar el estado de esta cuenta.";
    }
    if (status === 404) {
      return "El usuario seleccionado ya no existe.";
    }
    if (status === 403) {
      return "No tenés permisos para modificar el estado de usuarios.";
    }

    return "Ocurrió un error al actualizar el estado del usuario.";
  }

  return error instanceof Error
    ? error.message
    : "Ocurrió un error inesperado al cambiar el estado.";
};

export function ConfirmarEstadoModal({
  visible,
  usuario,
  onClose,
  onSuccess,
}: ConfirmarEstadoModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setIsSubmitting(false);
      setErrorMessage(null);
    }
  }, [visible, usuario?.id]);

  if (!usuario) return null;

  const nuevoEstado = !usuario.activo;
  const esDesactivacion = !nuevoEstado;

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleConfirm = async () => {
    if (isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const actualizado = await cambiarEstadoUsuarioAction(usuario.id, {
        activo: nuevoEstado,
      });
      onSuccess(actualizado);
    } catch (error) {
      setErrorMessage(parseError(error));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.modalCard}>
          <View style={styles.header}>
            <View
              style={[
                styles.iconBadge,
                esDesactivacion
                  ? styles.iconBadgeDanger
                  : styles.iconBadgeSuccess,
              ]}
            >
              <Ionicons
                name={
                  esDesactivacion ? "ban-outline" : "checkmark-circle-outline"
                }
                size={22}
                color={esDesactivacion ? colores.error : colores.exito}
              />
            </View>

            <View style={styles.headerTextBlock}>
              <Text style={styles.title}>
                {esDesactivacion ? "Desactivar cuenta" : "Activar cuenta"}
              </Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {usuario.nombreUsuario} · {usuario.email}
              </Text>
            </View>

            <Pressable
              onPress={handleClose}
              disabled={isSubmitting}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Cerrar modal"
            >
              <Ionicons name="close" size={22} color={colores.tenue} />
            </Pressable>
          </View>

          <Text style={styles.description}>
            {esDesactivacion
              ? "Al desactivar esta cuenta, el usuario no podrá iniciar sesión y se revocarán sus sesiones activas."
              : "Al reactivar esta cuenta, el usuario volverá a poder iniciar sesión y utilizar la plataforma normalmente."}
          </Text>

          {errorMessage ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{errorMessage}</Text>
            </View>
          ) : null}

          <View style={styles.actionsRow}>
            <TouchableOpacity
              activeOpacity={0.75}
              style={styles.cancelButton}
              onPress={handleClose}
              disabled={isSubmitting}
            >
              <Text style={styles.cancelButtonText}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              style={[
                styles.confirmButton,
                esDesactivacion
                  ? styles.confirmButtonDanger
                  : styles.confirmButtonSuccess,
                isSubmitting && styles.buttonDisabled,
              ]}
              onPress={handleConfirm}
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <ActivityIndicator
                  size="small"
                  color={esDesactivacion ? colores.texto : colores.fondo}
                />
              ) : (
                <Text
                  style={[
                    styles.confirmButtonText,
                    esDesactivacion
                      ? styles.confirmTextLight
                      : styles.confirmTextDark,
                  ]}
                >
                  {esDesactivacion ? "Sí, desactivar" : "Sí, activar"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(7, 9, 15, 0.78)",
    justifyContent: "center",
    padding: 18,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    alignSelf: "center",
    backgroundColor: colores.superficie,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 14,
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 1,
  },
  iconBadgeDanger: {
    backgroundColor: "rgba(231, 76, 60, 0.14)",
    borderColor: "rgba(231, 76, 60, 0.45)",
  },
  iconBadgeSuccess: {
    backgroundColor: "rgba(46, 204, 113, 0.14)",
    borderColor: "rgba(46, 204, 113, 0.45)",
  },
  headerTextBlock: {
    flex: 1,
  },
  title: {
    color: colores.texto,
    fontSize: 18,
    fontWeight: "700",
  },
  subtitle: {
    color: colores.tenue,
    fontSize: 12,
    marginTop: 2,
  },
  description: {
    color: colores.texto,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  errorBanner: {
    backgroundColor: "rgba(231, 76, 60, 0.14)",
    borderWidth: 1,
    borderColor: colores.error,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorBannerText: {
    color: colores.texto,
    fontSize: 13,
    lineHeight: 18,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colores.fondo,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  cancelButtonText: {
    color: colores.tenue,
    fontSize: 14,
    fontWeight: "700",
  },
  confirmButton: {
    flex: 1.3,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonDanger: {
    backgroundColor: colores.error,
  },
  confirmButtonSuccess: {
    backgroundColor: colores.exito,
  },
  confirmButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  confirmTextLight: {
    color: colores.texto,
  },
  confirmTextDark: {
    color: colores.fondo,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
});
