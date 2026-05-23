import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Logo } from "~/components/Logo";
import { supabase } from "~/lib/supabase";

export default function Signup() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [pwd, setPwd] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit() {
    if (!email || !pwd || !fullName) {
      Alert.alert("Almost there", "Please fill name, email and password.");
      return;
    }
    if (pwd.length < 6) {
      Alert.alert("Weak password", "Use at least 6 characters.");
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.signUp({
      email,
      password: pwd,
      options: { data: { full_name: fullName, phone } },
    });
    setLoading(false);
    if (error) return Alert.alert("Sign up failed", error.message);
    router.replace("/onboarding/profile");
  }

  return (
    <View
      className="flex-1"
      style={{ backgroundColor: "#F5F7FB", overflow: "hidden" }}
    >
      <StatusBar style="dark" />

      {/* Photo background — same zoom/shift recipe as the welcome screen */}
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

      {/* Stronger upper scrim — the form needs a clean canvas */}
      <LinearGradient
        colors={[
          "rgba(245,247,251,0.96)",
          "rgba(245,247,251,0.92)",
          "rgba(245,247,251,0.6)",
          "rgba(245,247,251,0)",
        ]}
        locations={[0, 0.55, 0.78, 1]}
        style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0 }}
      />

      <SafeAreaView edges={["top"]} className="flex-1">
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          className="flex-1"
        >
          <ScrollView
            contentContainerStyle={{ flexGrow: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View className="flex-1 px-7 pt-2">
              {/* Top row */}
              <View className="flex-row items-center justify-between">
                <Pressable
                  onPress={() => router.back()}
                  className="w-10 h-10 rounded-2xl items-center justify-center"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.85)",
                    shadowColor: "#0B1220",
                    shadowOpacity: 0.06,
                    shadowRadius: 8,
                    shadowOffset: { width: 0, height: 2 },
                  }}
                >
                  <Ionicons name="chevron-back" size={20} color="#0B1220" />
                </Pressable>
                <Logo height={38} />
              </View>

              {/* Headline */}
              <View className="mt-8">
                <Text
                  className="font-bold tracking-tight"
                  style={{
                    fontSize: 34,
                    lineHeight: 38,
                    letterSpacing: -0.8,
                    color: "#0B1220",
                  }}
                >
                  Create your{"\n"}
                  <Text style={{ color: "#3F6E4F" }}>account.</Text>
                </Text>
                <Text className="text-[14px] mt-2" style={{ color: "#4A5470" }}>
                  30 seconds. Then start renting & lending.
                </Text>
              </View>

              {/* Form */}
              <View className="mt-7 gap-3">
                <FloatingField
                  icon="person-outline"
                  placeholder="Full name"
                  value={fullName}
                  onChangeText={setFullName}
                />
                <FloatingField
                  icon="mail-outline"
                  placeholder="Email"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <FloatingField
                  icon="call-outline"
                  placeholder="Phone (optional)"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                />
                <FloatingField
                  icon="lock-closed-outline"
                  placeholder="Password (min 6 chars)"
                  value={pwd}
                  onChangeText={setPwd}
                  secureTextEntry={!showPwd}
                  right={
                    <Pressable onPress={() => setShowPwd((v) => !v)}>
                      <Ionicons
                        name={showPwd ? "eye-off-outline" : "eye-outline"}
                        size={18}
                        color="#6B7693"
                      />
                    </Pressable>
                  }
                />
              </View>

              {/* CTA + terms */}
              <View className="mt-5">
                <Pressable
                  onPress={onSubmit}
                  disabled={loading}
                  className="active:opacity-90"
                  style={{
                    backgroundColor: "#0B1220",
                    paddingVertical: 16,
                    borderRadius: 999,
                    alignItems: "center",
                    shadowColor: "#0B1220",
                    shadowOpacity: 0.3,
                    shadowRadius: 20,
                    shadowOffset: { width: 0, height: 12 },
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  <Text className="text-white text-base font-semibold tracking-tight">
                    {loading ? "Creating…" : "Create account"}
                  </Text>
                </Pressable>
                <Text
                  className="text-center text-[11px] mt-3 px-6 leading-4"
                  style={{ color: "#4A5470" }}
                >
                  By continuing you agree to PassKaro's{" "}
                  <Text className="font-semibold" style={{ color: "#0B1220" }}>
                    Terms
                  </Text>{" "}
                  &{" "}
                  <Text className="font-semibold" style={{ color: "#0B1220" }}>
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </View>

              <View className="flex-1" />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Bottom link — anchored to the very bottom of the device,
         small soft pill so it sits cleanly over the leaves */}
      <View
        style={{
          alignItems: "center",
          paddingBottom: 24,
          paddingTop: 8,
        }}
      >
        <View
          style={{
            paddingHorizontal: 14,
            paddingVertical: 6,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.6)",
          }}
        >
          <Text className="text-sm" style={{ color: "#0B1220" }}>
            Already have an account?{" "}
            <Link href="/(auth)/login" className="font-bold">
              Sign in
            </Link>
          </Text>
        </View>
      </View>
    </View>
  );
}

function FloatingField({
  icon,
  right,
  ...input
}: {
  icon: keyof typeof Ionicons.glyphMap;
  right?: React.ReactNode;
} & React.ComponentProps<typeof TextInput>) {
  return (
    <View
      className="flex-row items-center rounded-2xl px-4"
      style={{
        backgroundColor: "rgba(255,255,255,0.92)",
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.6)",
        shadowColor: "#0B1220",
        shadowOpacity: 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
      }}
    >
      <Ionicons name={icon} size={18} color="#6B7693" />
      <TextInput
        placeholderTextColor="#9AA4BD"
        className="flex-1 py-3.5 text-ink-900 text-base ml-2"
        {...input}
      />
      {right}
    </View>
  );
}
