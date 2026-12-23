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

interface LoginFieldErrors {
  email?: string;
  password?: string;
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
      status === 401
        ? 'Email o contraseña incorrectos.'
        : status === 403
          ? 'Tu cuenta está desactivada o no tiene permisos para ingresar.'
          : status === 400
            ? 'Revisá los datos ingresados.'
            : 'Ocurrió un error inesperado al iniciar sesión.';

    return {
      status,
      title: data?.title ?? 'Error al iniciar sesión',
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
        : 'Ocurrió un error inesperado al iniciar sesión.',
  };
};

const extractFieldErrors = (
  validationErrors?: Record<string, string[]>
): LoginFieldErrors => {
  if (!validationErrors) return {};

  const mapped: LoginFieldErrors = {};

  for (const [key, messages] of Object.entries(validationErrors)) {
    const firstMessage = messages?.[0];
    if (!firstMessage) continue;

    const normalizedKey = key.toLowerCase();
    if (normalizedKey.includes('email')) {
      mapped.email = firstMessage;
    } else if (normalizedKey.includes('password')) {
      mapped.password = firstMessage;
    }
  }

  return mapped;
};

export default function LoginScreen() {
  const { login } = useAuth();
  const passwordInputRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [generalError, setGeneralError] = useState<string | null>(null);

  const validateForm = (): boolean => {
    const errors: LoginFieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = 'Ingresá tu email.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = 'El formato del email no es válido.';
    }

    if (!password) {
      errors.password = 'Ingresá tu contraseña.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
    if (generalError) setGeneralError(null);
  };

  const handlePasswordChange = (value: string) => {
    setPassword(value);
    if (fieldErrors.password) {
      setFieldErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (generalError) setGeneralError(null);
  };

  const handleSubmit = async () => {
    if (isSubmitting) return;

    setGeneralError(null);
    if (!validateForm()) return;

    setIsSubmitting(true);
    try {
      await login({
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
            <Text style={styles.title}>Iniciar sesión</Text>
            <Text style={styles.subtitle}>
              Ingresá con tu cuenta para acceder a las máquinas y tu saldo.
            </Text>
          </View>

          {generalError ? (
            <View style={styles.errorBanner} accessibilityRole="alert">
              <Text style={styles.errorBannerText}>{generalError}</Text>
            </View>
          ) : null}

          <View style={styles.fieldGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={[
                styles.input,
                fieldErrors.email ? styles.inputError : undefined,
              ]}
              value={email}
              onChangeText={handleEmailChange}
              placeholder="jugador@casinoob.com"
              placeholderTextColor={colores.tenue}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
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
                onChangeText={handlePasswordChange}
                placeholder="Tu contraseña"
                placeholderTextColor={colores.tenue}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="password"
                textContentType="password"
                returnKeyType="done"
                editable={!isSubmitting}
                onSubmitEditing={handleSubmit}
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
              <Text style={styles.submitButtonText}>Ingresar</Text>
            )}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿No tenés cuenta? </Text>
            <Link href={'/(auth)/register' as Href} asChild>
              <Pressable disabled={isSubmitting}>
                <Text style={styles.footerLink}>Registrate</Text>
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
