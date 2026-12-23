import { useAuth } from "@/presentation/hooks/AuthContext";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import { Redirect, Stack, type Href } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const AdminLogoutButton = () => {
  const { logout } = useAuth();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    try {
      await logout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <TouchableOpacity
      activeOpacity={0.75}
      style={[
        styles.logoutButton,
        isLoggingOut && styles.logoutButtonDisabled,
      ]}
      onPress={handleLogout}
      disabled={isLoggingOut}
      accessibilityRole="button"
      accessibilityLabel="Cerrar sesión"
    >
      {isLoggingOut ? (
        <ActivityIndicator size="small" color={colores.error} />
      ) : (
        <Ionicons name="log-out-outline" size={18} color={colores.error} />
      )}
      <Text style={styles.logoutText}>
        {isLoggingOut ? "Saliendo..." : "Salir"}
      </Text>
    </TouchableOpacity>
  );
};

const AdminLayout = () => {
  const { status, isAdmin } = useAuth();

  if (status === "checking") {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colores.dorado} />
      </View>
    );
  }

  if (status === "unauthenticated") {
    return <Redirect href={"/(auth)/login" as Href} />;
  }

  if (!isAdmin) {
    return <Redirect href={"/(drawer)/(tabs)" as Href} />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colores.superficie },
        headerTintColor: colores.dorado,
        headerTitleStyle: { fontWeight: "bold" },
        contentStyle: { backgroundColor: colores.fondo },
        headerRight: () => <AdminLogoutButton />,
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: "Panel de Administración",
        }}
      />
    </Stack>
  );
};

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colores.fondo,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginRight: 4,
    borderRadius: 8,
    backgroundColor: "rgba(231, 76, 60, 0.12)",
    borderWidth: 1,
    borderColor: colores.error,
  },
  logoutButtonDisabled: {
    opacity: 0.7,
  },
  logoutText: {
    color: colores.error,
    fontSize: 13,
    fontWeight: "700",
  },
});

export default AdminLayout;
