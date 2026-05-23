import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";
import { inr } from "~/lib/format";
import type { ItemRow } from "~/types/db";
import { Badge } from "./Badge";

export function ItemCard({
  item,
  distanceKm,
  horizontal,
}: {
  item: ItemRow;
  distanceKm?: number | null;
  horizontal?: boolean;
}) {
  const router = useRouter();
  const cover = item.images?.[0];
  if (horizontal) {
    return (
      <Pressable
        onPress={() => router.push(`/item/${item.id}` as any)}
        className="w-56 mr-3"
      >
        <View
          className="bg-white rounded-3xl overflow-hidden border border-ink-100"
          style={{
            shadowColor: "#0B1220",
            shadowOffset: { width: 0, height: 8 },
            shadowOpacity: 0.06,
            shadowRadius: 14,
            elevation: 3,
          }}
        >
          <View className="h-32 bg-ink-100">
            {cover ? (
              <Image source={{ uri: cover }} style={{ flex: 1 }} contentFit="cover" />
            ) : (
              <View className="flex-1 items-center justify-center">
                <Ionicons name="image-outline" size={28} color="#9AA4BD" />
              </View>
            )}
            {item.high_value ? (
              <View className="absolute top-2 left-2">
                <Badge tone="dark">Premium</Badge>
              </View>
            ) : null}
          </View>
          <View className="p-3">
            <Text numberOfLines={1} className="text-ink-900 font-semibold">
              {item.title}
            </Text>
            <View className="flex-row items-center justify-between mt-1.5">
              <Text className="text-brand-600 font-bold">{inr(item.daily_price)}/day</Text>
              {distanceKm != null ? (
                <Text className="text-ink-400 text-xs">{distanceKm.toFixed(1)} km</Text>
              ) : null}
            </View>
          </View>
        </View>
      </Pressable>
    );
  }
  return (
    <Pressable
      onPress={() => router.push(`/item/${item.id}` as any)}
      className="mb-3"
    >
      <View
        className="bg-white rounded-3xl overflow-hidden flex-row border border-ink-100"
        style={{
          shadowColor: "#0B1220",
          shadowOffset: { width: 0, height: 6 },
          shadowOpacity: 0.05,
          shadowRadius: 14,
          elevation: 3,
        }}
      >
        <View className="w-28 h-28 bg-ink-100">
          {cover ? (
            <Image source={{ uri: cover }} style={{ flex: 1 }} contentFit="cover" />
          ) : (
            <View className="flex-1 items-center justify-center">
              <Ionicons name="image-outline" size={24} color="#9AA4BD" />
            </View>
          )}
        </View>
        <View className="flex-1 p-3 justify-between">
          <View>
            <Text numberOfLines={1} className="text-ink-900 font-semibold text-base">
              {item.title}
            </Text>
            <Text numberOfLines={2} className="text-ink-400 text-xs mt-0.5">
              {item.description ?? "No description"}
            </Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-brand-600 font-bold">{inr(item.daily_price)}/day</Text>
            <View className="flex-row items-center gap-1">
              {distanceKm != null ? (
                <Text className="text-ink-400 text-xs">{distanceKm.toFixed(1)} km</Text>
              ) : null}
              <Ionicons name="star" size={12} color="#F59E0B" />
              <Text className="text-ink-700 text-xs font-semibold">
                {item.rating?.toFixed?.(1) ?? "0.0"}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </Pressable>
  );
}
