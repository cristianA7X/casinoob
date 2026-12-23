import { isAxiosError } from 'axios';
import { Link, type Href } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import type {
  ApiError,
  ProblemDetailsResponse,
} from '../../infrastructure/interfaces';
import { useAuth } from '../../presentation/hooks/AuthContext';
import { colores } from '../../presentation/theme/colors';

interface RegisterFieldErrors {
  nombreUsuario?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const parseProblemDetailsError = (error: unknown): ApiError => {
  if (isAxiosError<ProblemDetailsResponse>(error)) {
    if (!error.response) {
      return {
        status: 0,
        title: 'Error de conexión',
        message:
          'No se pudo conectar con el servidor. Verificá tu conexión y que la API esté activa.',
        isNetworkError: true,
      };
    }

    const status = error.response.status;
    const data = error.response.data;

    const fallbackByStatus =
      status === 409
        ? 'Ya existe una cuenta registrada con ese email o nombre de usuario.'
        : status === 400
          ? 'Revisá los datos ingresados.'
          : 'Ocurrió un error inesperado al crear la cuenta.';

    return {
      status,
      title: data?.title ?? 'Error al registrarse',
      message: data?.detail || fallbackByStatus,
      code: data?.code,
      traceId: data?.traceId,
      validationErrors: data?.errors,
    };
  }

  return {
    status: 0,
    title: 'Error inesperado',
    message:
      error instanceof Error
        ? error.message
        : 'Ocurrió un error inesperado al crear la cuenta.',
  };
};

const extractFieldErrors = (
  validationErrors?: Record<string, string[]>
): RegisterFieldErrors => {
  if (!validationErrors) return {};

  const mapped: RegisterFieldErrors = {};

  for (const [key, messages] of Object.entries(validationErrors)) {
    const firstMessage = messages?.[0];
    if (!firstMessage) continue;

    const normalizedKey = key.toLowerCase();
    if (normalizedKey.includes('nombre')) {
      mapped.nombreUsuario = firstMessage;
    } else if (normalizedKey.includes('email')) {
      mapped.email = firstMessage;
    } else if (normalizedKey.includes('password')) {
      mapped.password = firstMessage;
    }
  }

  return mapped;
};

export default function RegisterScreen() {
  const { register } = useAuth();

  const emailInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmPasswordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [nombreUsuario, setNombreUsuario] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const clearFieldError = (field: keyof RegisterFieldErrors) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (generalError) setGeneralError(null);
  };

  const validateForm = (): boolean => {
    const errors: RegisterFieldErrors = {};
    const trimmedNombre = nombreUsuario.trim();
    const trimmedEmail = email.trim();

    if (!trimmedNombre) {
      errors.nombreUsuario = 'Ingresá un nombre de usuario.';
    } else if (trimmedNombre.length < 3 || trimmedNombre.length > 50) {
      errors.nombreUsuario = 'Debe tener entre 3 y 50 caracteres.';
    }

    if (!trimmedEmail) {
      errors.email = 'Ingresá tu email.';
    } else if (trimmedEmail.length > 255) {
      errors.email = 'El email no puede superar los 255 caracteres.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'El formato del email no es válido.';
    }

    if (!password) {
      errors.password = 'Ingresá una contraseña.';
    } else if (password.length < 8 || password.length > 100) {
      errors.password = 'La contraseña debe tener entre 8 y 100 caracteres.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Confirmá tu contraseña.';
    } else if (confirmPassword !== password) {
      errors.confirmPassword = 'Las contraseñas no coinciden.';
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
      await register({
        nombreUsuario: nombreUsuario.trim(),
        email: email.trim(),
        password,
      });
    } catch (error) {
      const apiError = parseProblemDetailsError(error);
      const serverFieldErrors = extractFieldErrors(apiError.validationErrors);

      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(serverFieldErrors);
      }

      setGeneralError(apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.brand}>CASINOOB</Text>
            <Text style={styles.title}>Crear cuenta</Text>
            <Text style={styles.subtitle}>
              Registrate para recibir tu bono inicial y empezar a jugar.
            </Text>
          </View>

          {generalError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{generalError}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Nombre de usuario</Text>
            <TextInput
              style={[
                styles.input,
                fieldErrors.nombreUsuario ? styles.inputError : undefined,
              ]}
              value={nombreUsuario}
              onChangeText={(value) => {
                setNombreUsuario(value);
                clearFieldError('nombreUsuario');
              }}
              placeholder="Ej. JugadorPro"
              placeholderTextColor={colores.tenue}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="username"
              textContentType="username"
              returnKeyType="next"
              maxLength={50}
              editable={!isSubmitting}
              onSubmitEditing={() => emailInputRef.current?.focus()}
            />
            {fieldErrors.nombreUsuario ? (
              <Text style={styles.fieldErrorText}>
                {fieldErrors.nombreUsuario}
              </Text>
            ) : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              ref={emailInputRef}
              style={[
                styles.input,
                fieldErrors.email ? styles.inputError : undefined,
              ]}
              value={email}
              onChangeText={(value) => {
                setEmail(value);
                clearFieldError('email');
              }}
              placeholder="jugador@casinoob.com"
              placeholderTextColor={colores.tenue}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              maxLength={255}
              editable={!isSubmitting}
              onSubmitEditing={() => passwordInputRef.current?.focus()}
            />
            {fieldErrors.email ? (
              <Text style={styles.fieldErrorText}>{fieldErrors.email}</Text>
            ) : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Contraseña</Text>
            <View
              style={[
                styles.passwordWrapper,
                fieldErrors.password ? styles.inputError : undefined,
              ]}
            >
              <TextInput
                ref={passwordInputRef}
                style={styles.passwordInput}
                value={password}
                onChangeText={(value) => {
                  setPassword(value);
                  clearFieldError('password');
                }}
                placeholder="Mínimo 8 caracteres"
                placeholderTextColor={colores.tenue}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                maxLength={100}
                editable={!isSubmitting}
                onSubmitEditing={() => confirmPasswordInputRef.current?.focus()}
              />
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.toggleButton}
                onPress={() => setShowPassword((prev) => !prev)}
                disabled={isSubmitting}
              >
                <Text style={styles.toggleButtonText}>
                  {showPassword ? 'Ocultar' : 'Mostrar'}
                </Text>
              </TouchableOpacity>
            </View>
            {fieldErrors.password ? (
              <Text style={styles.fieldErrorText}>{fieldErrors.password}</Text>
            ) : null}
          </View>

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Confirmar contraseña</Text>
            <View
              style={[
                styles.passwordWrapper,
                fieldErrors.confirmPassword ? styles.inputError : undefined,
              ]}
            >
              <TextInput
                ref={confirmPasswordInputRef}
                style={styles.passwordInput}
                value={confirmPassword}
                onChangeText={(value) => {
                  setConfirmPassword(value);
                  clearFieldError('confirmPassword');
                }}
                placeholder="Repetí tu contraseña"
                placeholderTextColor={colores.tenue}
                secureTextEntry={!showConfirmPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                maxLength={100}
                editable={!isSubmitting}
                onSubmitEditing={handleSubmit}
              />
              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.toggleButton}
                onPress={() => setShowConfirmPassword((prev) => !prev)}
                disabled={isSubmitting}
              >
                <Text style={styles.toggleButtonText}>
                  {showConfirmPassword ? 'Ocultar' : 'Mostrar'}
                </Text>
              </TouchableOpacity>
            </View>
            {fieldErrors.confirmPassword ? (
              <Text style={styles.fieldErrorText}>
                {fieldErrors.confirmPassword}
              </Text>
            ) : null}
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            style={[
              styles.submitButton,
              isSubmitting && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator color={colores.fondo} />
            ) : (
              <Text style={styles.submitButtonText}>Registrarme</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿Ya tenés cuenta? </Text>
            <Link href={'/(auth)/login' as Href} asChild>
              <Pressable disabled={isSubmitting}>
                <Text style={styles.footerLink}>Iniciá sesión</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 32,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: colores.superficie,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  header: {
    marginBottom: 24,
  },
  brand: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 2,
    color: colores.dorado,
    marginBottom: 6,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: colores.texto,
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    color: colores.tenue,
  },
  errorBanner: {
    backgroundColor: 'rgba(231, 76, 60, 0.14)',
    borderWidth: 1,
    borderColor: colores.error,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 18,
  },
  errorBannerText: {
    color: colores.texto,
    fontSize: 13,
    lineHeight: 18,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colores.texto,
    marginBottom: 6,
  },
  input: {
    backgroundColor: colores.fondo,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colores.texto,
  },
  passwordWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colores.fondo,
    borderWidth: 1,
    borderColor: colores.borde,
    borderRadius: 10,
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    color: colores.texto,
  },
  toggleButton: {
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  toggleButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: colores.dorado,
  },
  inputError: {
    borderColor: colores.error,
  },
  fieldErrorText: {
    color: colores.error,
    fontSize: 12,
    marginTop: 5,
  },
  submitButton: {
    backgroundColor: colores.dorado,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: colores.fondo,
    fontSize: 15,
    fontWeight: '700',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 22,
  },
  footerText: {
    color: colores.tenue,
    fontSize: 14,
  },
  footerLink: {
    color: colores.dorado,
    fontSize: 14,
    fontWeight: '700',
  },
});
