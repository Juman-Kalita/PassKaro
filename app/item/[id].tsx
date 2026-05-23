import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Avatar } from "~/components/Avatar";
import { Badge } from "~/components/Badge";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { StatusPill } from "~/components/StatusPill";
import { inr } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { ItemRow, UserRow } from "~/types/db";

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { userId, profile } = useAuth();
  const [item, setItem] = useState<ItemRow | null>(null);
  const [owner, setOwner] = useState<UserRow | null>(null);
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    if (!id) return;
    (async () => {
      const { data } = await supabase.from("items").select("*").eq("id", id).maybeSingle();
      setItem(data as ItemRow | null);
      if (data?.owner_id) {
        const { data: o } = await supabase
          .from("users")
          .select("*")
          .eq("id", data.owner_id)
          .maybeSingle();
        setOwner(o as UserRow | null);
      }
    })();
  }, [id]);

  if (!item) {
    return (
      <View className="flex-1 items-center justify-center bg-ink-50">
        <ActivityIndicator color="#2755F4" />
      </View>
    );
  }

  const isOwner = userId === item.owner_id;
  const blockedHighValue =
    item.high_value &&
    (profile?.kyc_status !== "approved");
  const images = item.images?.length ? item.images : [];

  return (
    <View className="flex-1 bg-ink-50">
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
        <View className="bg-ink-900 h-72 relative">
          {images.length ? (
            <FlatList
              data={images}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const i = Math.round(e.nativeEvent.contentOffset.x / e.nativeEvent.layoutMeasurement.width);
                setImgIdx(i);
              }}
              keyExtractor={(_, i) => `${i}`}
              renderItem={({ item: src }) => (
                <Image
                  source={{ uri: src }}
                  style={{ width: 400, maxWidth: "100%", height: 288 }}
                  contentFit="cover"
                />
              )}
              style={{ flex: 1 }}
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <Ionicons name="image-outline" size={56} color="#4A5470" />
            </View>
          )}

          <SafeAreaView edges={["top"]} className="absolute top-0 left-0 right-0 px-5 pt-2">
            <View className="flex-row items-center justify-between">
              <Pressable
                onPress={() => router.back()}
                className="w-10 h-10 rounded-2xl bg-black/40 items-center justify-center"
              >
                <Ionicons name="chevron-back" size={20} color="#fff" />
              </Pressable>
              <View className="flex-row gap-2">
                <Pressable className="w-10 h-10 rounded-2xl bg-black/40 items-center justify-center">
                  <Ionicons name="heart-outline" size={18} color="#fff" />
                </Pressable>
                <Pressable className="w-10 h-10 rounded-2xl bg-black/40 items-center justify-center">
                  <Ionicons name="share-outline" size={18} color="#fff" />
                </Pressable>
              </View>
            </View>
          </SafeAreaView>

          {images.length > 1 ? (
            <View className="absolute bottom-3 self-center flex-row gap-1.5">
              {images.map((_, i) => (
                <View
                  key={i}
                  className={`h-1.5 rounded-full ${
                    i === imgIdx ? "bg-white w-6" : "bg-white/40 w-1.5"
                  }`}
                />
              ))}
            </View>
          ) : null}
        </View>

        <View className="px-5 pt-5">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-3">
              <Text className="text-ink-900 text-2xl font-bold tracking-tight">{item.title}</Text>
              <View className="flex-row items-center gap-1.5 mt-1.5">
                <Ionicons name="star" size={14} color="#F59E0B" />
                <Text className="text-ink-700 font-semibold text-sm">
                  {item.rating?.toFixed?.(1) ?? "0.0"}
                </Text>
                <Text className="text-ink-400 text-sm">· {item.total_bookings} rentals</Text>
              </View>
            </View>
            <StatusPill status={item.status} />
          </View>

          <View className="flex-row gap-2 mt-3">
            {item.high_value ? <Badge tone="dark">Premium item</Badge> : null}
            <Badge tone="brand">{item.condition.replace("_", " ")}</Badge>
            {item.high_value ? <Badge tone="warn">KYC required</Badge> : null}
          </View>

          <Card padding="md" className="mt-4">
            <View className="flex-row items-center gap-3">
              <Avatar uri={owner?.profile_image} name={owner?.full_name} />
              <View className="flex-1">
                <Text className="text-ink-400 text-xs">Listed by</Text>
                <Text className="text-ink-900 font-semibold">
                  {owner?.full_name ?? "Owner"}
                </Text>
              </View>
              <View className="items-end">
                <View className="flex-row items-center gap-1">
                  <Ionicons name="shield-checkmark" size={14} color="#10B981" />
                  <Text className="text-trust-600 text-xs font-semibold">
                    Trust {(owner?.trust_score ?? 5).toFixed(1)}
                  </Text>
                </View>
                <Text className="text-ink-400 text-xs mt-0.5 capitalize">
                  KYC {owner?.kyc_status ?? "—"}
                </Text>
              </View>
            </View>
          </Card>

          <View className="flex-row gap-3 mt-4">
            <View className="flex-1 bg-white rounded-2xl p-3 border border-ink-100">
              <Text className="text-ink-400 text-xs">Hourly</Text>
              <Text className="text-ink-900 font-bold text-lg">{inr(item.hourly_price)}</Text>
            </View>
            <View className="flex-1 bg-brand-500 rounded-2xl p-3">
              <Text className="text-white opacity-80 text-xs">Per day</Text>
              <Text className="text-white font-bold text-lg">{inr(item.daily_price)}</Text>
            </View>
            <View className="flex-1 bg-white rounded-2xl p-3 border border-ink-100">
              <Text className="text-ink-400 text-xs">Deposit</Text>
              <Text className="text-ink-900 font-bold text-lg">{inr(item.deposit_amount)}</Text>
            </View>
          </View>

          <View className="mt-5">
            <Text className="text-ink-900 font-bold mb-1.5">About this item</Text>
            <Text className="text-ink-500 leading-6">
              {item.description ?? "No description provided."}
            </Text>
          </View>

          <View className="mt-5">
            <Text className="text-ink-900 font-bold mb-1.5">Pickup location</Text>
            <Card padding="md">
              <View className="flex-row items-start gap-3">
                <View className="w-10 h-10 rounded-2xl bg-brand-50 items-center justify-center">
                  <Ionicons name="location" size={18} color="#2755F4" />
                </View>
                <View className="flex-1">
                  <Text className="text-ink-900 font-semibold">
                    {item.address ?? "Address not provided"}
                  </Text>
                  <Text className="text-ink-400 text-xs mt-0.5">
                    Hyperlocal delivery available within 4 km
                  </Text>
                </View>
              </View>
            </Card>
          </View>

          {blockedHighValue ? (
            <Card padding="md" tone="tinted" className="mt-4">
              <View className="flex-row items-start gap-2">
                <Ionicons name="warning" size={18} color="#D97706" />
                <Text className="flex-1 text-ink-700 text-sm">
                  This is a high-value item. Complete KYC before booking.
                </Text>
              </View>
            </Card>
          ) : null}
        </View>
      </ScrollView>

      <SafeAreaView edges={["bottom"]} className="absolute left-0 right-0 bottom-0 bg-white border-t border-ink-100">
        <View className="px-5 py-3 flex-row gap-3 items-center">
          <View>
            <Text className="text-ink-400 text-xs">From</Text>
            <Text className="text-ink-900 font-bold text-lg">{inr(item.daily_price)}/day</Text>
          </View>
          <View className="flex-1">
            {isOwner ? (
              <Button variant="dark" onPress={() => router.push("/(tabs)/owner" as any)}>
                Manage listing
              </Button>
            ) : (
              <Button
                disabled={!!blockedHighValue}
                onPress={() => router.push({ pathname: "/booking/new", params: { itemId: item.id } } as any)}
              >
                Book now
              </Button>
            )}
          </View>
        </View>
      </SafeAreaView>
    </View>
  );
}
