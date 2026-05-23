import { Ionicons } from "@expo/vector-icons";
import { useRouter, useSegments } from "expo-router";
import { Pressable, Text, View } from "react-native";

export function Header({
  title,
  subtitle,
  back = true,
  right,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: React.ReactNode;
}) {
  const router = useRouter();
  return (
    <View className="flex-row items-center mb-4">
      {back ? (
        <Pressable
          onPress={() => router.back()}
          className="w-10 h-10 rounded-2xl bg-white items-center justify-center mr-3 border border-ink-100"
        >
          <Ionicons name="chevron-back" size={20} color="#0B1220" />
        </Pressable>
      ) : null}
      <View className="flex-1">
        <Text className="text-ink-900 text-2xl font-bold tracking-tight">{title}</Text>
        {subtitle ? <Text className="text-ink-400 text-sm">{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}
