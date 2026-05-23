import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "~/components/Button";
import { Input } from "~/components/Input";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { AppRole } from "~/types/db";

const ROLES: { key: AppRole; title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: "renter", title: "I'll rent stuff", subtitle: "Browse and book nearby items.", icon: "bag-outline" },
  { key: "owner", title: "I'll list my stuff", subtitle: "Earn from idle gear.", icon: "cube-outline" },
  { key: "commuter", title: "I can deliver", subtitle: "Earn while on your route.", icon: "bicycle-outline" },
];

export default function ProfileOnboarding() {
  const router = useRouter();
  const { profile, refreshProfile } = useAuth();
  const [name, setName] = useState(profile?.full_name ?? "");
  const [phone, setPhone] = useState(profile?.phone ?? "");
  const [picked, setPicked] = useState<Set<AppRole>>(new Set(["renter"]));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setName(profile?.full_name ?? "");
    setPhone(profile?.phone ?? "");
  }, [profile]);

  function toggle(r: AppRole) {
    const next = new Set(picked);
    if (next.has(r)) next.delete(r);
    else next.add(r);
    if (next.size === 0) next.add("renter");
    setPicked(next);
  }

  async function onSave() {
    if (!name) {
      Alert.alert("Add your name", "We need this to show your trust profile.");
      return;
    }
    setSaving(true);
    const { data: sess } = await supabase.auth.getSession();
    const uid = sess.session?.user.id;
    if (!uid) {
      setSaving(false);
      return;
    }
    const primary: AppRole = picked.has("owner")
      ? "owner"
      : picked.has("commuter")
      ? "commuter"
      : "renter";
    const { error: e1 } = await supabase
      .from("users")
      .update({ full_name: name, phone, primary_role: primary })
      .eq("id", uid);
    // ensure roles
    const rolesToInsert = Array.from(picked).map((role) => ({ user_id: uid, role }));
    if (rolesToInsert.length) {
      await supabase.from("user_roles").upsert(rolesToInsert, { onConflict: "user_id,role" });
    }
    setSaving(false);
    if (e1) return Alert.alert("Couldn't save", e1.message);
    await refreshProfile();
    router.replace("/(tabs)" as any);
  }

  return (
    <SafeAreaView edges={["top"]} className="flex-1 bg-ink-50">
      <ScrollView contentContainerStyle={{ paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
        <View className="px-6 pt-6">
          <Text className="text-ink-900 text-3xl font-bold tracking-tight">Set up your profile</Text>
          <Text className="text-ink-400 mt-1.5">Tell us how you'd like to use PassKaro.</Text>
        </View>
        <View className="px-6 mt-6">
          <Input label="Full name" value={name} onChangeText={setName} placeholder="Aarav Patel" />
          <Input
            label="Phone"
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 9xxxxxxxxx"
            keyboardType="phone-pad"
            hint="Phone OTP verification placeholder. Will be required for KYC."
          />

          <Text className="text-ink-700 text-sm font-semibold mb-2 mt-2">
            Pick all that apply — you can switch any time.
          </Text>
          <View className="gap-3">
            {ROLES.map((r) => {
              const on = picked.has(r.key);
              return (
                <Pressable
                  key={r.key}
                  onPress={() => toggle(r.key)}
                  className={`flex-row items-center p-4 rounded-3xl border-2 ${
                    on ? "border-brand-500 bg-brand-50" : "border-ink-100 bg-white"
                  }`}
                >
                  <View
                    className={`w-12 h-12 rounded-2xl items-center justify-center mr-3 ${
                      on ? "bg-brand-500" : "bg-ink-100"
                    }`}
                  >
                    <Ionicons name={r.icon} size={22} color={on ? "#fff" : "#4A5470"} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-ink-900 font-semibold text-base">{r.title}</Text>
                    <Text className="text-ink-400 text-xs">{r.subtitle}</Text>
                  </View>
                  <Ionicons
                    name={on ? "checkmark-circle" : "ellipse-outline"}
                    size={22}
                    color={on ? "#2755F4" : "#CDD4E3"}
                  />
                </Pressable>
              );
            })}
          </View>

          <View className="mt-8">
            <Button onPress={onSave} loading={saving} size="lg">
              Continue
            </Button>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
