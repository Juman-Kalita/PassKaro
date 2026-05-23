import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Alert, Pressable, Text, View } from "react-native";
import { Avatar } from "~/components/Avatar";
import { Badge } from "~/components/Badge";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Screen } from "~/components/Screen";
import { useAuth } from "~/store/auth";
import { StatusPill } from "~/components/StatusPill";

const TIERS = {
  tier1: { label: "Tier 1 — Starter", body: "Low-value items only.", tone: "neutral" as const },
  tier2: { label: "Tier 2 — Trusted", body: "Unlocked after 10 successful deliveries.", tone: "brand" as const },
  tier3: { label: "Tier 3 — Pro", body: "High-value items, KYC approved.", tone: "trust" as const },
};

export default function Profile() {
  const router = useRouter();
  const { profile, roles, signOut } = useAuth();
  const tier = TIERS[(profile?.commuter_tier ?? "tier1") as keyof typeof TIERS];

  async function onLogout() {
    Alert.alert("Sign out?", "You can sign back in any time.", [
      { text: "Cancel" },
      {
        text: "Sign out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/(auth)/welcome");
        },
      },
    ]);
  }

  const Row = ({
    icon,
    label,
    onPress,
    right,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
    right?: React.ReactNode;
  }) => (
    <Pressable
      onPress={onPress}
      className="flex-row items-center bg-white rounded-2xl p-4 mb-2 active:opacity-80 border border-ink-100"
    >
      <View className="w-10 h-10 bg-brand-50 rounded-2xl items-center justify-center mr-3">
        <Ionicons name={icon} size={18} color="#2755F4" />
      </View>
      <Text className="flex-1 text-ink-900 font-semibold">{label}</Text>
      {right ?? <Ionicons name="chevron-forward" size={18} color="#9AA4BD" />}
    </Pressable>
  );

  return (
    <Screen>
      <View className="flex-row items-center justify-between mb-5">
        <Text className="text-ink-900 text-2xl font-bold tracking-tight">Profile</Text>
        <Pressable onPress={onLogout} className="w-10 h-10 rounded-2xl bg-white items-center justify-center border border-ink-100">
          <Ionicons name="log-out-outline" size={18} color="#0B1220" />
        </Pressable>
      </View>

      <Card padding="lg" className="mb-4">
        <View className="flex-row items-center gap-4">
          <Avatar uri={profile?.profile_image} name={profile?.full_name} size={64} />
          <View className="flex-1">
            <Text className="text-ink-900 font-bold text-lg">
              {profile?.full_name ?? "Unnamed user"}
            </Text>
            <Text className="text-ink-400 text-xs">{profile?.email}</Text>
            <View className="flex-row gap-2 mt-2 flex-wrap">
              {roles.map((r) => (
                <Badge key={r} tone="brand">
                  {r}
                </Badge>
              ))}
            </View>
          </View>
        </View>

        <View className="flex-row gap-3 mt-4">
          <View className="flex-1 bg-ink-50 rounded-2xl p-3">
            <Text className="text-ink-400 text-xs font-semibold">Trust score</Text>
            <Text className="text-ink-900 font-bold text-lg">
              {(profile?.trust_score ?? 5).toFixed(1)}
              <Text className="text-ink-400 text-xs"> / 5</Text>
            </Text>
          </View>
          <View className="flex-1 bg-ink-50 rounded-2xl p-3">
            <Text className="text-ink-400 text-xs font-semibold">KYC</Text>
            <View className="mt-1">
              <StatusPill status={profile?.kyc_status ?? "not_submitted"} />
            </View>
          </View>
        </View>
      </Card>

      {roles.includes("commuter") ? (
        <Card padding="lg" className="mb-4">
          <Badge tone={tier.tone}>{tier.label}</Badge>
          <Text className="text-ink-500 text-sm mt-2">{tier.body}</Text>
          <Text className="text-ink-400 text-xs mt-1">
            Completed deliveries: {profile?.total_deliveries ?? 0}
          </Text>
        </Card>
      ) : null}

      <Row icon="card-outline" label="KYC verification" onPress={() => router.push("/kyc" as any)} />
      <Row icon="wallet-outline" label="Wallet & payouts" onPress={() => router.push("/wallet" as any)} />
      <Row icon="notifications-outline" label="Notifications" onPress={() => router.push("/notifications" as any)} />
      {roles.includes("commuter") ? (
        <Row
          icon="map-outline"
          label="My routes"
          onPress={() => router.push("/commuter/routes" as any)}
        />
      ) : null}
      <Row
        icon="people-outline"
        label="Switch / add roles"
        onPress={() => router.push("/onboarding/profile" as any)}
      />
      {profile?.is_admin ? (
        <Row
          icon="shield-checkmark-outline"
          label="Open admin panel"
          onPress={() => router.push("/admin" as any)}
        />
      ) : null}

      <View className="mt-4">
        <Button variant="secondary" onPress={onLogout}>
          Sign out
        </Button>
      </View>
    </Screen>
  );
}
