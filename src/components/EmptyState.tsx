import { Ionicons } from "@expo/vector-icons";
import { Text, View } from "react-native";
import { ReactNode } from "react";

export function EmptyState({
  icon = "sparkles-outline",
  title,
  body,
  action,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  body?: string;
  action?: ReactNode;
}) {
  return (
    <View className="items-center justify-center py-16 px-6">
      <View className="bg-brand-50 w-20 h-20 rounded-full items-center justify-center mb-4">
        <Ionicons name={icon} size={32} color="#2755F4" />
      </View>
      <Text className="text-ink-900 text-lg font-bold tracking-tight text-center">{title}</Text>
      {body ? (
        <Text className="text-ink-400 text-sm mt-1.5 text-center leading-5">{body}</Text>
      ) : null}
      {action ? <View className="mt-5 self-stretch">{action}</View> : null}
    </View>
  );
}
