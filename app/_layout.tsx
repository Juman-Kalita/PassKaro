import "../global.css";
import { useEffect } from "react";
import { Stack, useRouter, useSegments } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useAuth } from "~/store/auth";
import { View, ActivityIndicator } from "react-native";

function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const segments = useSegments();
  const { userId, loading, profile } = useAuth();

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === "(auth)";
    const inOnboard = segments[0] === "onboarding";
    if (!userId && !inAuth) router.replace("/(auth)/welcome");
    else if (userId && !profile?.full_name && !inOnboard && !inAuth) {
      router.replace("/onboarding/profile");
    } else if (userId && inAuth) {
      router.replace("/(tabs)" as any);
    }
  }, [userId, loading, segments, profile]);

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-ink-50">
        <ActivityIndicator color="#2755F4" />
      </View>
    );
  }
  return <>{children}</>;
}

export default function RootLayout() {
  const hydrate = useAuth((s) => s.hydrate);
  useEffect(() => {
    hydrate();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <AuthGate>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: "#F5F7FB" } }}>
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding/profile" />
          <Stack.Screen name="item/[id]" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="item/add" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="booking/new" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="booking/[id]" />
          <Stack.Screen name="payment" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="wallet" />
          <Stack.Screen name="kyc" />
          <Stack.Screen name="dispute/new" options={{ animation: "slide_from_bottom" }} />
          <Stack.Screen name="dispute/[id]" />
          <Stack.Screen name="commuter/routes" />
          <Stack.Screen name="commuter/jobs" />
        </Stack>
      </AuthGate>
    </GestureHandlerRootView>
  );
}
