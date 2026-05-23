import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { FlatList, Pressable, Text, View } from "react-native";
import { Avatar } from "~/components/Avatar";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { ItemCard } from "~/components/ItemCard";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { CategoryRow, ItemRow } from "~/types/db";

const SORTS = [
  { key: "nearest", label: "Nearest" },
  { key: "cheapest", label: "Cheapest" },
  { key: "top", label: "Top rated" },
  { key: "new", label: "Newest" },
] as const;

export default function Discover() {
  const router = useRouter();
  const { profile } = useAuth();
  const [items, setItems] = useState<ItemRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("new");
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    const catP = supabase.from("categories").select("*").order("name");
    let q = supabase.from("items").select("*").eq("status", "available").eq("is_paused", false);
    if (activeCat) q = q.eq("category_id", activeCat);
    if (search) q = q.ilike("title", `%${search}%`);
    if (sort === "cheapest") q = q.order("daily_price", { ascending: true });
    else if (sort === "top") q = q.order("rating", { ascending: false });
    else q = q.order("created_at", { ascending: false });
    const [{ data: cats }, { data: its }] = await Promise.all([catP, q.limit(50)]);
    setCategories(cats ?? []);
    setItems((its ?? []) as ItemRow[]);
  }, [activeCat, search, sort]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  async function onRefresh() {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }

  const featured = items.slice(0, 6);
  const rest = items.slice(6);

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing} padded={false}>
      <View className="px-5">
        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row items-center gap-3">
            <Avatar name={profile?.full_name} uri={profile?.profile_image} size={42} />
            <View>
              <Text className="text-ink-400 text-xs">Welcome back</Text>
              <Text className="text-ink-900 font-bold text-base">
                {profile?.full_name?.split(" ")[0] ?? "Guest"}
              </Text>
            </View>
          </View>
          <View className="flex-row gap-2">
            <Pressable
              onPress={() => router.push("/notifications" as any)}
              className="w-10 h-10 rounded-2xl bg-white items-center justify-center border border-ink-100"
            >
              <Ionicons name="notifications-outline" size={20} color="#0B1220" />
            </Pressable>
            <Pressable
              onPress={() => router.push("/wallet" as any)}
              className="w-10 h-10 rounded-2xl bg-white items-center justify-center border border-ink-100"
            >
              <Ionicons name="wallet-outline" size={20} color="#0B1220" />
            </Pressable>
          </View>
        </View>

        <Card tone="dark" padding="lg" className="mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1">
              <Badge tone="brand">Hyperlocal</Badge>
              <Text className="text-white text-xl font-bold mt-2 leading-6">
                Rent anything{"\n"}within 2–4 km.
              </Text>
              <Text className="text-ink-300 text-xs mt-1">
                Verified owners. OTP handovers. Local delivery.
              </Text>
            </View>
            <Ionicons name="location" size={56} color="#7C9AFF" style={{ opacity: 0.5 }} />
          </View>
        </Card>

        <Input
          placeholder="Search cameras, blazers, calculators…"
          value={search}
          onChangeText={setSearch}
          icon={<Ionicons name="search-outline" size={18} color="#9AA4BD" />}
        />
      </View>

      <View className="mb-4">
        <Text className="text-ink-700 font-bold px-5 mb-2">Categories</Text>
        <FlatList
          horizontal
          data={[{ id: "all", name: "All", icon: "grid", description: null, created_at: "" } as CategoryRow, ...categories]}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingHorizontal: 20 }}
          showsHorizontalScrollIndicator={false}
          renderItem={({ item }) => {
            const on = (item.id === "all" && !activeCat) || activeCat === item.id;
            return (
              <Pressable
                onPress={() => setActiveCat(item.id === "all" ? null : item.id)}
                className={`mr-2 px-4 py-2.5 rounded-full border ${
                  on ? "bg-ink-900 border-ink-900" : "bg-white border-ink-100"
                }`}
              >
                <View className="flex-row items-center gap-1.5">
                  {item.icon ? (
                    <Ionicons
                      name={item.icon as any}
                      size={14}
                      color={on ? "#fff" : "#4A5470"}
                    />
                  ) : null}
                  <Text className={`font-semibold text-sm ${on ? "text-white" : "text-ink-700"}`}>
                    {item.name}
                  </Text>
                </View>
              </Pressable>
            );
          }}
        />
      </View>

      <View className="flex-row items-center justify-between px-5 mb-2">
        <Text className="text-ink-700 font-bold">Trending nearby</Text>
        <View className="flex-row gap-1">
          {SORTS.map((s) => (
            <Pressable
              key={s.key}
              onPress={() => setSort(s.key)}
              className={`px-2.5 py-1 rounded-full ${sort === s.key ? "bg-brand-500" : "bg-ink-100"}`}
            >
              <Text
                className={`text-xs font-semibold ${
                  sort === s.key ? "text-white" : "text-ink-600"
                }`}
              >
                {s.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <FlatList
        horizontal
        data={featured}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ paddingHorizontal: 20 }}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => <ItemCard item={item} horizontal />}
      />

      <View className="px-5 mt-6">
        <Text className="text-ink-700 font-bold mb-2">All available</Text>
        {rest.length === 0 && featured.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title="No items yet"
            body="Be the first to list something in your area, or check back soon."
          />
        ) : (
          rest.map((it) => <ItemCard key={it.id} item={it} />)
        )}
      </View>

      <View className="px-5 mt-8">
        <Card tone="tinted" padding="lg">
          <Text className="text-brand-700 text-xs font-semibold uppercase tracking-widest">
            Trust & Safety
          </Text>
          <Text className="text-ink-900 font-bold mt-1">
            Every handover is OTP-secured. KYC-verified high-value items.
          </Text>
          <Text className="text-ink-500 text-xs mt-1">
            Deposit hold, damage waiver, and dispute resolution built in.
          </Text>
        </Card>
      </View>
    </Screen>
  );
}
