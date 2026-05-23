import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { ActionTile, StatTile } from "~/components/Tile";
import { inr, timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { BookingRow, ItemRow } from "~/types/db";

type Job = BookingRow & { item?: Pick<ItemRow, "title" | "address" | "item_value"> };

const TIER_INFO = {
  tier1: { label: "Tier 1 — Starter", maxValue: 5000, body: "Items under ₹5,000 only." },
  tier2: { label: "Tier 2 — Trusted", maxValue: 25000, body: "Unlocked: items up to ₹25,000." },
  tier3: { label: "Tier 3 — Pro", maxValue: Infinity, body: "Unlocked: any value with KYC." },
};

export default function CommuterTab() {
  const router = useRouter();
  const { userId, profile } = useAuth();
  const [available, setAvailable] = useState<Job[]>([]);
  const [active, setActive] = useState<Job[]>([]);
  const [earnings, setEarnings] = useState(0);

  const tier = profile?.commuter_tier ?? "tier1";
  const tierInfo = TIER_INFO[tier];

  const load = useCallback(async () => {
    if (!userId) return;
    // available jobs (no commuter yet, status = searching)
    const [{ data: avail }, { data: mine }, { data: wallet }] = await Promise.all([
      supabase
        .from("bookings")
        .select("*, item:items(title, address, item_value)")
        .eq("status", "searching_commuter")
        .is("commuter_id", null)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("bookings")
        .select("*, item:items(title, address, item_value)")
        .eq("commuter_id", userId)
        .in("status", [
          "commuter_assigned",
          "pickup_pending",
          "picked_up",
          "delivery_pending",
          "delivered",
          "rental_active",
          "return_pickup_pending",
          "returning",
        ])
        .order("created_at", { ascending: false }),
      supabase
        .from("wallet_transactions")
        .select("amount")
        .eq("user_id", userId)
        .eq("type", "credit"),
    ]);
    setAvailable(((avail ?? []) as Job[]).filter((j) => (j.item?.item_value ?? 0) <= tierInfo.maxValue));
    setActive((mine ?? []) as Job[]);
    setEarnings((wallet ?? []).reduce((s, r: any) => s + Number(r.amount), 0));
  }, [userId, tierInfo.maxValue]);

  useEffect(() => {
    load();
  }, [load]);

  async function takeJob(id: string) {
    if (!userId) return;
    await supabase
      .from("bookings")
      .update({ commuter_id: userId, status: "commuter_assigned" })
      .eq("id", id);
    await load();
  }

  return (
    <Screen onRefresh={load} refreshing={false}>
      <View className="flex-row items-center justify-between mb-4">
        <Text className="text-ink-900 text-2xl font-bold tracking-tight">Deliver</Text>
        <Pressable
          onPress={() => router.push("/commuter/routes" as any)}
          className="bg-white px-4 py-2.5 rounded-full flex-row items-center gap-1.5 border border-ink-100"
        >
          <Ionicons name="map-outline" size={16} color="#0B1220" />
          <Text className="text-ink-900 font-semibold text-sm">Routes</Text>
        </Pressable>
      </View>

      <Card padding="lg" tone="dark" className="mb-4">
        <View className="flex-row items-center justify-between">
          <View className="flex-1">
            <Badge tone="brand">{tierInfo.label}</Badge>
            <Text className="text-white text-lg font-bold mt-2">{tierInfo.body}</Text>
            <Text className="text-ink-300 text-xs mt-1">
              Completed: {profile?.total_deliveries ?? 0} deliveries
            </Text>
          </View>
          <Ionicons name="ribbon" size={42} color="#7C9AFF" />
        </View>
      </Card>

      <View className="flex-row gap-3 mb-5">
        <StatTile label="Earnings" value={inr(earnings)} icon="cash" tone="trust" />
        <StatTile label="Active jobs" value={active.length} icon="bicycle" tone="brand" />
      </View>

      <View className="flex-row gap-3 mb-5">
        <ActionTile label="My routes" icon="map-outline" onPress={() => router.push("/commuter/routes" as any)} />
        <ActionTile label="Job history" icon="time-outline" onPress={() => router.push("/commuter/jobs" as any)} />
        <ActionTile label="KYC" icon="card-outline" onPress={() => router.push("/kyc" as any)} />
      </View>

      <Text className="text-ink-900 font-bold mb-2">Available jobs near you</Text>
      {available.length === 0 ? (
        <Card padding="md" className="mb-4">
          <Text className="text-ink-400 text-sm">No matching jobs right now. Check back soon.</Text>
        </Card>
      ) : (
        available.map((j) => (
          <Card key={j.id} padding="md" className="mb-2">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-2">
                <Text className="text-ink-900 font-bold">{j.item?.title ?? "Item"}</Text>
                <Text className="text-ink-400 text-xs" numberOfLines={1}>
                  {j.item?.address ?? "Address pending"}
                </Text>
                <Text className="text-ink-400 text-xs mt-1">{timeAgo(j.created_at)}</Text>
              </View>
              <View className="items-end">
                <Text className="text-trust-700 font-bold">{inr(j.commuter_fee)}</Text>
                <Text className="text-ink-400 text-xs">Payout</Text>
              </View>
            </View>
            <Pressable
              onPress={() => takeJob(j.id)}
              className="bg-ink-900 mt-3 py-2.5 rounded-2xl items-center"
            >
              <Text className="text-white font-semibold text-sm">Accept job</Text>
            </Pressable>
          </Card>
        ))
      )}

      <Text className="text-ink-900 font-bold mt-4 mb-2">Active deliveries</Text>
      {active.length === 0 ? (
        <EmptyState icon="bicycle-outline" title="No active jobs" body="Accept a job to get started." />
      ) : (
        active.map((j) => (
          <Card
            key={j.id}
            padding="md"
            className="mb-2"
            onPress={() => router.push(`/booking/${j.id}` as any)}
          >
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-2">
                <Text className="text-ink-900 font-bold">{j.item?.title ?? "Item"}</Text>
                <Text className="text-ink-400 text-xs">{j.item?.address ?? ""}</Text>
              </View>
              <StatusPill status={j.status} />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
