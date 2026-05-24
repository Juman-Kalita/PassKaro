import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, Text, View } from "react-native";
import { Avatar } from "~/components/Avatar";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Input } from "~/components/Input";
import { ItemCard } from "~/components/ItemCard";
import { Screen } from "~/components/Screen";
import { distanceKm } from "~/lib/format";
import { getCurrentLocation, type Coords } from "~/lib/location";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { CategoryRow, ItemRow } from "~/types/db";

const SORTS = [
  { key: "nearest", label: "Nearest" },
  { key: "cheapest", label: "Cheapest" },
  { key: "top", label: "Top rated" },
  { key: "new", label: "Newest" },
] as const;

const RADIUS_OPTIONS = [2, 4, 10, 25] as const; // km
const RADIUS_ANY = 0;

export default function Discover() {
  const router = useRouter();
  const { profile } = useAuth();
  const [items, setItems] = useState<ItemRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number]["key"]>("new");
  const [refreshing, setRefreshing] = useState(false);
  const [me, setMe] = useState<Coords | null>(null);
  const [locating, setLocating] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number>(RADIUS_ANY);

  // Try to fetch user's position once on mount (silent — no permission prompt
  // if the browser/system blocks it).
  useEffect(() => {
    (async () => {
      const pos = await getCurrentLocation();
      if (pos) setMe(pos);
    })();
  }, []);

  async function useMyLocation() {
    setLocating(true);
    const pos = await getCurrentLocation();
    setLocating(false);
    if (pos) {
      setMe(pos);
      setSort("nearest");
      if (radiusKm === RADIUS_ANY) setRadiusKm(4);
    }
  }

  const fetchData = useCallback(async () => {
    const catP = supabase.from("categories").select("*").order("name");
    let q = supabase.from("items").select("*").eq("status", "available").eq("is_paused", false);
    if (activeCat) q = q.eq("category_id", activeCat);
    if (search) q = q.ilike("title", `%${search}%`);
    if (sort === "cheapest") q = q.order("daily_price", { ascending: true });
    else if (sort === "top") q = q.order("rating", { ascending: false });
    else q = q.order("created_at", { ascending: false });
    const [{ data: cats }, { data: its }] = await Promise.all([catP, q.limit(80)]);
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

  // Compute distance for each item and apply radius filter / nearest sort.
  const itemsWithDistance = useMemo(() => {
    const enriched = items.map((it) => ({
      item: it,
      km:
        me && it.location_lat != null && it.location_lng != null
          ? distanceKm(
              { lat: me.lat, lng: me.lng },
              { lat: it.location_lat, lng: it.location_lng }
            )
          : null,
    }));

    let filtered = enriched;
    if (me && radiusKm > 0) {
      filtered = enriched.filter((e) => e.km != null && e.km <= radiusKm);
    }

    if (sort === "nearest" && me) {
      filtered = [...filtered].sort((a, b) => {
        if (a.km == null) return 1;
        if (b.km == null) return -1;
        return a.km - b.km;
      });
    }
    return filtered;
  }, [items, me, radiusKm, sort]);

  const featured = itemsWithDistance.slice(0, 6);
  const rest = itemsWithDistance.slice(6);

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

        {/* Location bar */}
        <Pressable
          onPress={useMyLocation}
          className="mb-3 flex-row items-center justify-between bg-white rounded-2xl px-4 py-3 border border-ink-100"
        >
          <View className="flex-row items-center gap-2.5 flex-1">
            <View className="w-8 h-8 rounded-xl bg-brand-50 items-center justify-center">
              {locating ? (
                <ActivityIndicator size="small" color="#2755F4" />
              ) : (
                <Ionicons
                  name={me ? "location" : "location-outline"}
                  size={16}
                  color="#2755F4"
                />
              )}
            </View>
            <View className="flex-1">
              <Text className="text-ink-400 text-[10px] font-semibold uppercase tracking-widest">
                Location
              </Text>
              <Text className="text-ink-900 text-sm font-semibold" numberOfLines={1}>
                {me
                  ? `${me.lat.toFixed(4)}, ${me.lng.toFixed(4)}`
                  : "Tap to use my current location"}
              </Text>
            </View>
          </View>
          <Ionicons
            name={me ? "refresh" : "chevron-forward"}
            size={16}
            color="#9AA4BD"
          />
        </Pressable>

        <Input
          placeholder="Search cameras, blazers, calculators…"
          value={search}
          onChangeText={setSearch}
          icon={<Ionicons name="search-outline" size={18} color="#9AA4BD" />}
        />

        {/* Radius chips — only meaningful when we have a position */}
        {me ? (
          <View className="flex-row items-center gap-2 mb-3">
            <Text className="text-ink-400 text-xs font-semibold">Within</Text>
            {[...RADIUS_OPTIONS].map((r) => (
              <Pressable
                key={r}
                onPress={() => setRadiusKm(r)}
                className={`px-3 py-1.5 rounded-full ${
                  radiusKm === r ? "bg-ink-900" : "bg-white border border-ink-100"
                }`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    radiusKm === r ? "text-white" : "text-ink-700"
                  }`}
                >
                  {r} km
                </Text>
              </Pressable>
            ))}
            <Pressable
              onPress={() => setRadiusKm(RADIUS_ANY)}
              className={`px-3 py-1.5 rounded-full ${
                radiusKm === RADIUS_ANY ? "bg-ink-900" : "bg-white border border-ink-100"
              }`}
            >
              <Text
                className={`text-xs font-semibold ${
                  radiusKm === RADIUS_ANY ? "text-white" : "text-ink-700"
                }`}
              >
                Any
              </Text>
            </Pressable>
          </View>
        ) : null}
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
        <Text className="text-ink-700 font-bold">
          {me ? `${itemsWithDistance.length} items nearby` : "Trending"}
        </Text>
        <View className="flex-row gap-1">
          {SORTS.map((s) => {
            const isNearestDisabled = s.key === "nearest" && !me;
            return (
              <Pressable
                key={s.key}
                onPress={() => !isNearestDisabled && setSort(s.key)}
                disabled={isNearestDisabled}
                className={`px-2.5 py-1 rounded-full ${
                  sort === s.key ? "bg-brand-500" : "bg-ink-100"
                } ${isNearestDisabled ? "opacity-50" : ""}`}
              >
                <Text
                  className={`text-xs font-semibold ${
                    sort === s.key ? "text-white" : "text-ink-600"
                  }`}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        horizontal
        data={featured}
        keyExtractor={(e) => e.item.id}
        contentContainerStyle={{ paddingHorizontal: 20 }}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <ItemCard item={item.item} distanceKm={item.km} horizontal />
        )}
      />

      <View className="px-5 mt-6">
        <Text className="text-ink-700 font-bold mb-2">All available</Text>
        {rest.length === 0 && featured.length === 0 ? (
          <EmptyState
            icon="search-outline"
            title={me ? "Nothing within range" : "No items yet"}
            body={
              me
                ? "Try widening your search radius, or check back soon."
                : "Be the first to list something in your area, or check back soon."
            }
          />
        ) : (
          rest.map((e) => <ItemCard key={e.item.id} item={e.item} distanceKm={e.km} />)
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
