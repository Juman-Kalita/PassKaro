import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { ItemCard } from "~/components/ItemCard";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { ActionTile, StatTile } from "~/components/Tile";
import { inr, timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { BookingRow, ItemRow } from "~/types/db";

type BookingWithItem = BookingRow & { item?: Pick<ItemRow, "title"> };

export default function OwnerTab() {
  const router = useRouter();
  const { userId } = useAuth();
  const [items, setItems] = useState<ItemRow[]>([]);
  const [bookings, setBookings] = useState<BookingWithItem[]>([]);
  const [earnings, setEarnings] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    const [{ data: its }, { data: bks }, { data: wallet }] = await Promise.all([
      supabase.from("items").select("*").eq("owner_id", userId).order("created_at", { ascending: false }),
      supabase
        .from("bookings")
        .select("*, item:items(title)")
        .eq("owner_id", userId)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("wallet_transactions")
        .select("amount, type")
        .eq("user_id", userId)
        .eq("type", "credit"),
    ]);
    setItems((its ?? []) as ItemRow[]);
    setBookings((bks ?? []) as BookingWithItem[]);
    const credit = (wallet ?? []).reduce((s, r: any) => s + Number(r.amount), 0);
    setEarnings(credit);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const activeListings = items.filter((i) => !i.is_paused && i.status === "available").length;
  const activeRentals = bookings.filter((b) =>
    ["picked_up", "delivery_pending", "rental_active", "delivered"].includes(b.status)
  ).length;
  const pendingRequests = bookings.filter((b) => b.status === "pending_owner_approval");

  async function togglePause(id: string, paused: boolean) {
    await supabase.from("items").update({ is_paused: !paused }).eq("id", id);
    await load();
  }

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-ink-900 text-2xl font-bold tracking-tight">Owner</Text>
        <Pressable
          onPress={() => router.push("/item/add" as any)}
          className="bg-ink-900 px-4 py-2.5 rounded-full flex-row items-center gap-1.5"
        >
          <Ionicons name="add" size={16} color="#fff" />
          <Text className="text-white font-semibold text-sm">Add item</Text>
        </Pressable>
      </View>

      <View className="flex-row gap-3 mb-3">
        <StatTile label="Total earnings" value={inr(earnings)} icon="trending-up" tone="trust" />
        <StatTile label="Active listings" value={activeListings} icon="cube" tone="brand" />
      </View>
      <View className="flex-row gap-3 mb-5">
        <StatTile label="Active rentals" value={activeRentals} icon="bag-handle" tone="dark" />
        <StatTile label="Pending requests" value={pendingRequests.length} icon="time" tone="warn" />
      </View>

      <View className="flex-row gap-3 mb-5">
        <ActionTile label="My items" icon="cube-outline" onPress={() => router.push("/item/add" as any)} />
        <ActionTile label="Wallet" icon="wallet-outline" onPress={() => router.push("/wallet" as any)} />
        <ActionTile label="KYC" icon="card-outline" onPress={() => router.push("/kyc" as any)} />
      </View>

      <Text className="text-ink-900 font-bold mb-2">Pending requests</Text>
      {pendingRequests.length === 0 ? (
        <Card padding="md" className="mb-5">
          <Text className="text-ink-400 text-sm">No new requests right now.</Text>
        </Card>
      ) : (
        pendingRequests.map((b) => (
          <Card
            key={b.id}
            padding="md"
            className="mb-2"
            onPress={() => router.push(`/booking/${b.id}` as any)}
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-ink-900 font-bold" numberOfLines={1}>
                  {b.item?.title ?? "Item"}
                </Text>
                <Text className="text-ink-400 text-xs">{timeAgo(b.created_at)}</Text>
              </View>
              <View className="items-end">
                <Text className="text-brand-600 font-bold">{inr(b.total_amount)}</Text>
                <StatusPill status={b.status} />
              </View>
            </View>
          </Card>
        ))
      )}

      <Text className="text-ink-900 font-bold mt-3 mb-2">My listings</Text>
      {items.length === 0 ? (
        <EmptyState
          icon="cube-outline"
          title="No listings yet"
          body="Earn from idle gear. Add your first item in under a minute."
        />
      ) : (
        items.map((it) => (
          <View key={it.id}>
            <ItemCard item={it} />
            <View className="flex-row gap-2 -mt-2 mb-3">
              <Pressable
                onPress={() => togglePause(it.id, it.is_paused)}
                className="bg-white border border-ink-100 px-3 py-1.5 rounded-full"
              >
                <Text className="text-ink-700 text-xs font-semibold">
                  {it.is_paused ? "Unpause" : "Pause listing"}
                </Text>
              </Pressable>
              {it.is_paused ? <Badge tone="warn">Paused</Badge> : null}
            </View>
          </View>
        ))
      )}
    </Screen>
  );
}
