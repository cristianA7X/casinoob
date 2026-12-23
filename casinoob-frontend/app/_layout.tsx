import "../global.css";
import { AuthProvider, useAuth } from "@/presentation/hooks/AuthContext";
import { CasinoProvider } from "@/presentation/hooks/CasinoContext";
import { colores } from "@/presentation/theme/colors";
import {
  Stack,
  useRootNavigationState,
  useRouter,
  useSegments,
  type Href,
} from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";

const RootNavigator = () => {
  const { status, isAdmin } = useAuth();
  const segments = useSegments();
  const router = useRouter();
  const rootNavigationState = useRootNavigationState();

  const isNavigationReady = Boolean(rootNavigationState?.key);
  const firstSegment = segments[0] as string | undefined;
  const inAuthGroup = firstSegment === "(auth)";
  const inAdminGroup = firstSegment === "(admin)";

  useEffect(() => {
    if (!isNavigationReady || status === "checking") return;

    if (status === "unauthenticated") {
      if (!inAuthGroup) {
        router.replace("/(auth)/login" as Href);
      }
      return;
    }

    if (isAdmin && !inAdminGroup) {
      router.replace("/(admin)" as Href);
    } else if (!isAdmin && (inAuthGroup || inAdminGroup)) {
      router.replace("/(drawer)/(tabs)" as Href);
    }
  }, [isNavigationReady, status, isAdmin, inAuthGroup, inAdminGroup, router]);

  if (status === "checking") {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colores.dorado} />
      </View>
    );
  }

  const isRedirecting =
    (status === "unauthenticated" && !inAuthGroup) ||
    (status === "authenticated" && isAdmin && !inAdminGroup) ||
    (status === "authenticated" && !isAdmin && (inAuthGroup || inAdminGroup));

  return (
    <View style={styles.container}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colores.fondo },
        }}
      >
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="(drawer)" />
        <Stack.Screen
          name="slot/[id]"
          options={{
            headerShown: true,
            title: "Slot",
            headerStyle: { backgroundColor: colores.superficie },
            headerTintColor: colores.dorado,
            headerTitleStyle: { fontWeight: "bold" },
          }}
        />
      </Stack>

      {isRedirecting ? (
        <View style={styles.redirectOverlay}>
          <ActivityIndicator size="large" color={colores.dorado} />
        </View>
      ) : null}
    </View>
  );
};

const RootLayout = () => {
  return (
    <GestureHandlerRootView style={styles.container}>
      <AuthProvider>
        <CasinoProvider>
          <StatusBar style="light" />
          <RootNavigator />
        </CasinoProvider>
      </AuthProvider>
    </GestureHandlerRootView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colores.fondo,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colores.fondo,
  },
  redirectOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: colores.fondo,
  },
});

export default RootLayout;
