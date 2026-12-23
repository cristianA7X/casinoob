import { ajustarFichasAction } from "@/core/actions/admin.actions";
import type {
  AjusteFichasResponse,
  ProblemDetailsResponse,
  UsuarioAdmin,
} from "@/infrastructure/interfaces";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import { isAxiosError } from "axios";
import { useEffect, useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type TipoOperacion = "acreditar" | "descontar";

interface AjusteFieldErrors {
  monto?: string;
  motivo?: string;
}

interface AjustarFichasModalProps {
  visible: boolean;
  usuario: UsuarioAdmin | null;
  onClose: () => void;
  onSuccess: (ajuste: AjusteFichasResponse) => void;
}

const MONTOS_RAPIDOS = [100, 500, 1000, 5000];
const MAX_MOTIVO = 200;

const formatearSaldo = (monto: number): string =>
  `$${monto.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const parseMonto = (raw: string): number => {
  const normalizado = raw.trim().replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(normalizado)) return Number.NaN;
  return Number(normalizado);
};

const extractFieldErrors = (
  validationErrors?: Record<string, string[]>
): AjusteFieldErrors => {
  if (!validationErrors) return {};

  const mapped: AjusteFieldErrors = {};

  for (const [key, messages] of Object.entries(validationErrors)) {
    const firstMessage = messages?.[0];
    if (!firstMessage) continue;

    const normalizedKey = key.toLowerCase();
    if (normalizedKey.includes("monto")) {
      mapped.monto = firstMessage;
    } else if (normalizedKey.includes("motivo")) {
      mapped.motivo = firstMessage;
    }
  }

  return mapped;
};

const parseError = (
  error: unknown
): { message: string; fieldErrors: AjusteFieldErrors } => {
  if (isAxiosError<ProblemDetailsResponse>(error)) {
    if (!error.response) {
      return {
        message:
          "No se pudo conectar con el servidor. Verificá tu conexión e intentá nuevamente.",
        fieldErrors: {},
      };
    }

    const status = error.response.status;
    const data = error.response.data;
    const fieldErrors = extractFieldErrors(data?.errors);

    const fallback =
      status === 400
        ? "Revisá el monto y el motivo ingresados."
        : status === 404
          ? "El usuario seleccionado ya no existe."
          : status === 403
            ? "No tenés permisos para ajustar fichas."
            : "No se pudo completar el ajuste de fichas.";

    return {
      message: data?.detail || fallback,
      fieldErrors,
    };
  }

  return {
    message:
      error instanceof Error
        ? error.message
        : "Ocurrió un error inesperado al ajustar fichas.",
    fieldErrors: {},
  };
};

export function AjustarFichasModal({
  visible,
  usuario,
  onClose,
  onSuccess,
}: AjustarFichasModalProps) {
  const motivoInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [operacion, setOperacion] = useState<TipoOperacion>("acreditar");
  const [montoTexto, setMontoTexto] = useState("");
  const [motivo, setMotivo] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AjusteFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      setOperacion("acreditar");
      setMontoTexto("");
      setMotivo("");
      setFieldErrors({});
      setGeneralError(null);
      setIsSubmitting(false);
    }
  }, [visible, usuario?.id]);

  if (!usuario) return null;

  const montoNumerico = parseMonto(montoTexto);
  const montoValido = Number.isFinite(montoNumerico) && montoNumerico > 0;
  const montoConSigno = montoValido
    ? operacion === "acreditar"
      ? montoNumerico
      : -montoNumerico
    : 0;
  const saldoProyectado = usuario.saldo + montoConSigno;
  const dejaSaldoNegativo = montoValido && saldoProyectado < 0;

  const handleClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const handleMontoChange = (value: string) => {
    const limpio = value.replace(/[^0-9.,]/g, "");
    setMontoTexto(limpio);
    if (fieldErrors.monto) {
      setFieldErrors((prev) => ({ ...prev, monto: undefined }));
    }
    if (generalError) setGeneralError(null);
  };

  const handleMotivoChange = (value: string) => {
    setMotivo(value);
    if (fieldErrors.motivo) {
      setFieldErrors((prev) => ({ ...prev, motivo: undefined }));
    }
    if (generalError) setGeneralError(null);
  };

  const validateForm = (): boolean => {
    const errors: AjusteFieldErrors = {};
    const motivoLimpio = motivo.trim();

    if (!montoTexto.trim()) {
      errors.monto = "Ingresá un monto.";
    } else if (!Number.isFinite(montoNumerico) || montoNumerico <= 0) {
      errors.monto = "Ingresá un monto válido mayor a 0 (hasta 2 decimales).";
    } else if (operacion === "descontar" && saldoProyectado < 0) {
      errors.monto = `El descuento supera el saldo actual (${formatearSaldo(usuario.saldo)}).`;
    }

    if (!motivoLimpio) {
      errors.motivo = "El motivo del ajuste es obligatorio.";
    } else if (motivoLimpio.length < 3 || motivoLimpio.length > MAX_MOTIVO) {
      errors.motivo = `El motivo debe tener entre 3 y ${MAX_MOTIVO} caracteres.`;
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    setGeneralError(null);
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      const resultado = await ajustarFichasAction(usuario.id, {
        monto: montoConSigno,
        motivo: motivo.trim(),
      });
      onSuccess(resultado);
    } catch (error) {
      const parsed = parseError(error);
      if (Object.keys(parsed.fieldErrors).length > 0) {
        setFieldErrors(parsed.fieldErrors);
      }
      setGeneralError(parsed.message);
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
      <KeyboardAvoidingView
        style={styles.backdrop}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={styles.scrollCenter}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.modalCard}>
            <View style={styles.header}>
              <View style={styles.headerTextBlock}>
                <Text style={styles.title}>Ajustar fichas</Text>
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

            <View style={styles.balancePreview}>
              <View style={styles.balanceCol}>
                <Text style={styles.balanceLabel}>Saldo actual</Text>
                <Text style={styles.balanceCurrent}>
                  {formatearSaldo(usuario.saldo)}
                </Text>
              </View>

              <Ionicons
                name="arrow-forward"
                size={18}
                color={colores.tenue}
              />

              <View style={styles.balanceColEnd}>
                <Text style={styles.balanceLabel}>Saldo resultante</Text>
                <Text
                  style={[
                    styles.balanceProjected,
                    dejaSaldoNegativo
                      ? styles.balanceNegative
                      : montoValido
                        ? operacion === "acreditar"
                          ? styles.balancePositive
                          : styles.balanceWarning
                        : styles.balanceNeutral,
                  ]}
                >
                  {formatearSaldo(saldoProyectado)}
                </Text>
              </View>
            </View>

            {generalError ? (
              <View style={styles.errorBanner} accessibilityRole="alert">
                <Text style={styles.errorBannerText}>{generalError}</Text>
              </View>
            ) : null}

            <View style={styles.segmentedRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                style={[
                  styles.segmentButton,
                  operacion === "acreditar" && styles.segmentActiveCredit,
                ]}
                onPress={() => {
                  setOperacion("acreditar");
                  if (fieldErrors.monto) {
                    setFieldErrors((prev) => ({ ...prev, monto: undefined }));
                  }
                }}
                disabled={isSubmitting}
              >
                <Ionicons
                  name="add-circle-outline"
                  size={17}
                  color={
                    operacion === "acreditar" ? colores.exito : colores.tenue
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    operacion === "acreditar" && styles.segmentTextCredit,
                  ]}
                >
                  Acreditar
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                style={[
                  styles.segmentButton,
                  operacion === "descontar" && styles.segmentActiveDebit,
                ]}
                onPress={() => {
                  setOperacion("descontar");
                  if (fieldErrors.monto) {
                    setFieldErrors((prev) => ({ ...prev, monto: undefined }));
                  }
                }}
                disabled={isSubmitting}
              >
                <Ionicons
                  name="remove-circle-outline"
                  size={17}
                  color={
                    operacion === "descontar" ? colores.error : colores.tenue
                  }
                />
                <Text
                  style={[
                    styles.segmentText,
                    operacion === "descontar" && styles.segmentTextDebit,
                  ]}
                >
                  Descontar
                </Text>
              </TouchableOpacity>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Monto</Text>
              <TextInput
                style={[
                  styles.input,
                  fieldErrors.monto ? styles.inputError : undefined,
                ]}
                value={montoTexto}
                onChangeText={handleMontoChange}
                placeholder="Ej. 500"
                placeholderTextColor={colores.tenue}
                keyboardType="decimal-pad"
                returnKeyType="next"
                editable={!isSubmitting}
                onSubmitEditing={() => motivoInputRef.current?.focus()}
              />

              <View style={styles.chipsRow}>
                {MONTOS_RAPIDOS.map((valor) => (
                  <TouchableOpacity
                    key={valor}
                    activeOpacity={0.7}
                    style={styles.chip}
                    onPress={() => handleMontoChange(String(valor))}
                    disabled={isSubmitting}
                  >
                    <Text style={styles.chipText}>
                      {operacion === "acreditar" ? "+" : "-"}${valor}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {fieldErrors.monto ? (
                <Text style={styles.fieldErrorText}>{fieldErrors.monto}</Text>
              ) : null}
            </View>

            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>Motivo</Text>
                <Text style={styles.charCount}>
                  {motivo.trim().length}/{MAX_MOTIVO}
                </Text>
              </View>
              <TextInput
                ref={motivoInputRef}
                style={[
                  styles.input,
                  styles.motivoInput,
                  fieldErrors.motivo ? styles.inputError : undefined,
                ]}
                value={motivo}
                onChangeText={handleMotivoChange}
                placeholder="Ej. Carga manual de fichas / Corrección de saldo"
                placeholderTextColor={colores.tenue}
                multiline
                maxLength={MAX_MOTIVO}
                textAlignVertical="top"
                editable={!isSubmitting}
              />
              {fieldErrors.motivo ? (
                <Text style={styles.fieldErrorText}>{fieldErrors.motivo}</Text>
              ) : null}
            </View>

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
                  operacion === "acreditar"
                    ? styles.confirmButtonCredit
                    : styles.confirmButtonDebit,
                  isSubmitting && styles.buttonDisabled,
                ]}
                onPress={handleSubmit}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <ActivityIndicator
                    size="small"
                    color={
                      operacion === "descontar" ? colores.texto : colores.fondo
                    }
                  />
                ) : (
                  <Text
                    style={[
                      styles.confirmButtonText,
                      operacion === "descontar" &&
                        styles.confirmButtonDebitText,
                    ]}
                  >
                    {operacion === "acreditar"
                      ? "Acreditar fichas"
                      : "Descontar fichas"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(7, 9, 15, 0.78)",
  },
  scrollCenter: {
    flexGrow: 1,
    justifyContent: "center",
    padding: 18,
  },
  modalCard: {
    width: "100%",
    maxWidth: 440,
    alignSelf: "center",
    backgroundColor: colores.superficie,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colores.borde,
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 16,
  },
  headerTextBlock: {
    flex: 1,
  },
  title: {
    color: colores.texto,
    fontSize: 19,
    fontWeight: "700",
  },
  subtitle: {
    color: colores.tenue,
    fontSize: 13,
    marginTop: 3,
  },
  balancePreview: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: colores.fondo,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colores.borde,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 16,
  },
  balanceCol: {
    flex: 1,
  },
  balanceColEnd: {
    flex: 1,
    alignItems: "flex-end",
  },
  balanceLabel: {
    color: colores.tenue,
    fontSize: 11,
    fontWeight: "600",
    marginBottom: 3,
  },
  balanceCurrent: {
    color: colores.dorado,
    fontSize: 16,
    fontWeight: "700",
  },
  balanceProjected: {
    fontSize: 16,
    fontWeight: "700",
  },
  balanceNeutral: {
    color: colores.texto,
  },
  balancePositive: {
    color: colores.exito,
  },
  balanceWarning: {
    color: colores.dorado,
  },
  balanceNegative: {
    color: colores.error,
  },
  errorBanner: {
    backgroundColor: "rgba(231, 76, 60, 0.14)",
    borderWidth: 1,
    borderColor: colores.error,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  errorBannerText: {
    color: colores.texto,
    fontSize: 13,
    lineHeight: 18,
  },
  segmentedRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 16,
  },
  segmentButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colores.fondo,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  segmentActiveCredit: {
    backgroundColor: "rgba(46, 204, 113, 0.14)",
    borderColor: colores.exito,
  },
  segmentActiveDebit: {
    backgroundColor: "rgba(231, 76, 60, 0.14)",
    borderColor: colores.error,
  },
  segmentText: {
    color: colores.tenue,
    fontSize: 13,
    fontWeight: "700",
  },
  segmentTextCredit: {
    color: colores.exito,
  },
  segmentTextDebit: {
    color: colores.error,
  },
  fieldGroup: {
    marginBottom: 15,
  },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  label: {
    color: colores.texto,
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 6,
  },
  charCount: {
    color: colores.tenue,
    fontSize: 11,
  },
  input: {
    backgroundColor: colores.fondo,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: colores.texto,
    fontSize: 15,
  },
  motivoInput: {
    minHeight: 76,
  },
  inputError: {
    borderColor: colores.error,
  },
  chipsRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginTop: 8,
  },
  chip: {
    backgroundColor: colores.fondo,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  chipText: {
    color: colores.dorado,
    fontSize: 12,
    fontWeight: "700",
  },
  fieldErrorText: {
    color: colores.error,
    fontSize: 12,
    marginTop: 5,
  },
  actionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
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
    flex: 1.4,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  confirmButtonCredit: {
    backgroundColor: colores.dorado,
  },
  confirmButtonDebit: {
    backgroundColor: colores.error,
  },
  confirmButtonText: {
    color: colores.fondo,
    fontSize: 14,
    fontWeight: "700",
  },
  confirmButtonDebitText: {
    color: colores.texto,
  },
  buttonDisabled: {
    opacity: 0.65,
  },
});
