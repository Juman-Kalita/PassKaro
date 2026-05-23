import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Image, Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Logo } from "~/components/Logo";

export default function Welcome() {
  const router = useRouter();
  return (
    <View
      className="flex-1"
      style={{ backgroundColor: "#F5F7FB", overflow: "hidden" }}
    >
      <StatusBar style="dark" />

      {/* Photo — slightly oversized & shifted left so the leaves cluster
         sits more centrally and the lighter right-side gradient stays
         off-screen. */}
      <Image
        source={require("../../assets/login-bg.png")}
        style={{
          position: "absolute",
          width: "118%",
          height: "100%",
          left: "-9%",
          top: 0,
        }}
        resizeMode="cover"
      />

      {/* Top white scrim so the headline reads cleanly. Fades out completely
         in the lower half — the leaves OWN the bottom of the screen. */}
      <LinearGradient
        colors={[
          "rgba(245,247,251,0.95)",
          "rgba(245,247,251,0.78)",
          "rgba(245,247,251,0.25)",
          "rgba(245,247,251,0)",
        ]}
        locations={[0, 0.3, 0.55, 0.85]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />

      <SafeAreaView edges={["top", "bottom"]} className="flex-1">
        <View className="flex-1 px-7 pt-2">
          {/* Wordmark */}
          <Logo />

          {/* Headline near the top */}
          <View className="mt-10">
            <Text
              className="font-bold tracking-tight"
              style={{
                fontSize: 44,
                lineHeight: 48,
                letterSpacing: -1.2,
                color: "#0B1220",
              }}
            >
              Don't buy it.{"\n"}
              <Text style={{ color: "#3F6E4F" }}>Borrow</Text> it.
            </Text>
            <Text className="mt-4 text-[15px] leading-6" style={{ color: "#4A5470" }}>
              Cameras, drills, blazers — rented from{"\n"}
              someone two streets away.
            </Text>
          </View>

          {/* Spacer — leaves dominate */}
          <View className="flex-1" />

          {/* CTA sits directly on the photo — no card backing.
             Dark pill against the leaves reads beautifully. */}
          <View className="pb-3">
            <Pressable
              onPress={() => router.push("/(auth)/signup")}
              className="active:opacity-90"
              style={{
                backgroundColor: "#0B1220",
                paddingVertical: 17,
                borderRadius: 999,
                alignItems: "center",
                shadowColor: "#0B1220",
                shadowOpacity: 0.35,
                shadowRadius: 24,
                shadowOffset: { width: 0, height: 14 },
              }}
            >
              <View className="flex-row items-center gap-2">
                <Text className="text-white text-base font-semibold tracking-tight">
                  Get started
                </Text>
                <Ionicons name="arrow-forward" size={16} color="#fff" />
              </View>
            </Pressable>

            <Pressable
              onPress={() => router.push("/(auth)/login")}
              className="active:opacity-70 pt-3 self-center"
              style={{
                paddingHorizontal: 14,
                paddingVertical: 6,
                borderRadius: 999,
                backgroundColor: "rgba(255,255,255,0.55)",
                marginTop: 12,
              }}
            >
              <Text className="text-center text-sm" style={{ color: "#0B1220" }}>
                Already a member?{" "}
                <Text className="font-bold">Sign in</Text>
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
