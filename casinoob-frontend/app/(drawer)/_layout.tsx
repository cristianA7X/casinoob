import { useAuth } from "@/presentation/hooks/AuthContext";
import { colores } from "@/presentation/theme/colors";
import { Ionicons } from "@expo/vector-icons";
import {
  DrawerContentScrollView,
  type DrawerContentComponentProps,
} from "@react-navigation/drawer";
import { Drawer } from "expo-router/drawer";
import { useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const formatearSaldo = (monto: number): string =>
  `$${monto.toLocaleString("es-AR", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const resolveIconColor = (color: unknown): string =>
  typeof color === "string" ? color : colores.tenue;

const CustomDrawerContent = (props: DrawerContentComponentProps) => {
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const nombreUsuario = user?.nombreUsuario ?? "Jugador";
  const inicial = nombreUsuario.trim().charAt(0).toUpperCase() || "J";
  const saldo = user?.saldo ?? 0;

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
    <View style={styles.drawerContainer}>
      <DrawerContentScrollView
        {...props}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.profileCard}>
          <View style={styles.profileRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{inicial}</Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={styles.username} numberOfLines={1}>
                {nombreUsuario}
              </Text>
              {user?.email ? (
                <Text style={styles.email} numberOfLines={1}>
                  {user.email}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.saldoBox}>
            <View style={styles.saldoLabelRow}>
              <Ionicons
                name="wallet-outline"
                size={16}
                color={colores.dorado}
              />
              <Text style={styles.saldoLabel}>Saldo disponible</Text>
            </View>
            <Text style={styles.saldoValue}>{formatearSaldo(saldo)}</Text>
          </View>
        </View>

        <View style={styles.menuSection}>
          {props.state.routes.map((route, index) => {
            const isFocused = props.state.index === index;
            const descriptor = props.descriptors[route.key];
            const options = descriptor?.options;

            const label =
              typeof options?.drawerLabel === "string"
                ? options.drawerLabel
                : typeof options?.title === "string"
                  ? options.title
                  : route.name;

            const tintColor = isFocused ? colores.dorado : colores.tenue;

            const onPress = () => {
              const event = props.navigation.emit({
                type: "drawerItemPress",
                target: route.key,
                canPreventDefault: true,
              });

              if (!event.defaultPrevented) {
                props.navigation.navigate(route.name, route.params);
              }
            };

            return (
              <TouchableOpacity
                key={route.key}
                activeOpacity={0.75}
                style={[
                  styles.drawerItem,
                  isFocused && styles.drawerItemActive,
                ]}
                onPress={onPress}
              >
                {options?.drawerIcon
                  ? options.drawerIcon({
                      focused: isFocused,
                      color: tintColor,
                      size: 20,
                    })
                  : null}
                <Text
                  style={[
                    styles.drawerItemLabel,
                    { color: tintColor },
                    isFocused && styles.drawerItemLabelActive,
                  ]}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </DrawerContentScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: Math.max(insets.bottom, 16) + 12 },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.75}
          style={[
            styles.logoutButton,
            isLoggingOut && styles.logoutButtonDisabled,
          ]}
          onPress={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color={colores.error} />
          ) : (
            <Ionicons
              name="log-out-outline"
              size={20}
              color={colores.error}
            />
          )}
          <Text style={styles.logoutText}>
            {isLoggingOut ? "Cerrando sesión..." : "Cerrar sesión"}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const DrawerLayout = () => {
  return (
    <Drawer
      drawerContent={(props) => (
        <CustomDrawerContent
          {...(props as unknown as DrawerContentComponentProps)}
        />
      )}
      screenOptions={{
        headerStyle: { backgroundColor: colores.superficie },
        headerTintColor: colores.dorado,
        headerTitleStyle: { fontWeight: "bold" },
        drawerStyle: { backgroundColor: colores.fondo },
        drawerActiveTintColor: colores.dorado,
        drawerInactiveTintColor: colores.tenue,
        drawerActiveBackgroundColor: colores.superficie,
      }}
    >
      <Drawer.Screen
        name="(tabs)"
        options={{
          drawerLabel: "Casino",
          title: "Casino Slots",
          drawerIcon: ({ color, size }) => (
            <Ionicons
              name="game-controller-outline"
              size={size}
              color={resolveIconColor(color)}
            />
          ),
        }}
      />
      <Drawer.Screen
        name="reglas"
        options={{
          drawerLabel: "Reglas y Pagos",
          title: "Reglas y Pagos",
          drawerIcon: ({ color, size }) => (
            <Ionicons
              name="book-outline"
              size={size}
              color={resolveIconColor(color)}
            />
          ),
        }}
      />
      <Drawer.Screen
        name="configuracion"
        options={{
          drawerLabel: "Configuración",
          title: "Configuración",
          drawerIcon: ({ color, size }) => (
            <Ionicons
              name="settings-outline"
              size={size}
              color={resolveIconColor(color)}
            />
          ),
        }}
      />
      <Drawer.Screen
        name="about"
        options={{
          drawerLabel: "Acerca de",
          title: "Acerca de",
          drawerIcon: ({ color, size }) => (
            <Ionicons
              name="information-circle-outline"
              size={size}
              color={resolveIconColor(color)}
            />
          ),
        }}
      />
    </Drawer>
  );
};

const styles = StyleSheet.create({
  drawerContainer: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  scrollContent: {
    paddingTop: 16,
  },
  profileCard: {
    marginHorizontal: 12,
    marginBottom: 12,
    padding: 14,
    backgroundColor: colores.superficie,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colores.borde,
  },
  profileRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colores.fondo,
    borderWidth: 1.5,
    borderColor: colores.dorado,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  avatarText: {
    color: colores.dorado,
    fontSize: 18,
    fontWeight: "700",
  },
  userInfo: {
    flex: 1,
  },
  username: {
    color: colores.texto,
    fontSize: 16,
    fontWeight: "700",
  },
  email: {
    color: colores.tenue,
    fontSize: 12,
    marginTop: 2,
  },
  saldoBox: {
    backgroundColor: colores.fondo,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colores.borde,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  saldoLabelRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  saldoLabel: {
    color: colores.tenue,
    fontSize: 12,
    fontWeight: "600",
  },
  saldoValue: {
    color: colores.dorado,
    fontSize: 15,
    fontWeight: "700",
  },
  menuSection: {
    paddingTop: 4,
    paddingHorizontal: 12,
    gap: 4,
  },
  drawerItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
  },
  drawerItemActive: {
    backgroundColor: colores.superficie,
  },
  drawerItemLabel: {
    fontSize: 15,
    fontWeight: "600",
  },
  drawerItemLabelActive: {
    fontWeight: "700",
  },
  footer: {
    paddingHorizontal: 14,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: colores.borde,
    backgroundColor: colores.fondo,
  },
  logoutButton: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    backgroundColor: "rgba(231, 76, 60, 0.12)",
    borderWidth: 1,
    borderColor: colores.error,
  },
  logoutButtonDisabled: {
    opacity: 0.7,
  },
  logoutText: {
    color: colores.error,
    fontSize: 14,
    fontWeight: "700",
  },
});

export default DrawerLayout;
