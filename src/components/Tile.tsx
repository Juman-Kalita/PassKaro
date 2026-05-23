import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";

export function StatTile({
  label,
  value,
  icon,
  tone = "brand",
}: {
  label: string;
  value: string | number;
  icon?: keyof typeof Ionicons.glyphMap;
  tone?: "brand" | "trust" | "warn" | "dark";
}) {
  const toneMap = {
    brand: { bg: "bg-brand-500", text: "text-white" },
    trust: { bg: "bg-trust-500", text: "text-white" },
    warn: { bg: "bg-warn-500", text: "text-white" },
    dark: { bg: "bg-ink-900", text: "text-white" },
  } as const;
  const t = toneMap[tone];
  return (
    <View
      className={`${t.bg} rounded-3xl p-4 flex-1`}
      style={{
        shadowColor: "#0B1220",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.12,
        shadowRadius: 14,
        elevation: 3,
      }}
    >
      {icon ? (
        <View className="bg-white/15 w-9 h-9 rounded-2xl items-center justify-center mb-3">
          <Ionicons name={icon} size={18} color="#fff" />
        </View>
      ) : null}
      <Text className={`${t.text} opacity-80 text-xs font-semibold`}>{label}</Text>
      <Text className={`${t.text} text-xl font-bold mt-0.5`}>{value}</Text>
    </View>
  );
}

export function ActionTile({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-1 bg-white rounded-3xl p-4 active:opacity-80 border border-ink-100"
    >
      <View className="bg-brand-50 w-10 h-10 rounded-2xl items-center justify-center mb-3">
        <Ionicons name={icon} size={20} color="#2755F4" />
      </View>
      <Text className="text-ink-900 font-semibold text-sm">{label}</Text>
    </Pressable>
  );
}
