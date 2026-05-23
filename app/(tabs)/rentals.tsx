import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { inr, statusLabel, timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { BookingRow, ItemRow } from "~/types/db";

const FILTERS = [
  { key: "active", label: "Active" },
  { key: "upcoming", label: "Upcoming" },
  { key: "past", label: "Past" },
] as const;

type WithItem = BookingRow & { item?: Pick<ItemRow, "title" | "images"> };

export default function Rentals() {
  const router = useRouter();
  const { userId } = useAuth();
  const [tab, setTab] = useState<(typeof FILTERS)[number]["key"]>("active");
  const [bookings, setBookings] = useState<WithItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("bookings")
      .select("*, item:items(title, images)")
      .eq("renter_id", userId)
      .order("created_at", { ascending: false });
    setBookings((data ?? []) as WithItem[]);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = bookings.filter((b) => {
    const active = [
      "owner_accepted",
      "searching_commuter",
      "commuter_assigned",
      "pickup_pending",
      "picked_up",
      "delivery_pending",
      "delivered",
      "rental_active",
      "return_requested",
      "return_pickup_pending",
      "returning",
    ];
    const past = ["completed", "cancelled", "returned"];
    if (tab === "active") return active.includes(b.status);
    if (tab === "upcoming") return b.status === "pending_owner_approval";
    if (tab === "past") return past.includes(b.status);
    return true;
  });

  async function onRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <Screen onRefresh={onRefresh} refreshing={refreshing}>
      <Text className="text-ink-900 text-2xl font-bold tracking-tight mb-4">My rentals</Text>

      <View className="flex-row gap-2 mb-4">
        {FILTERS.map((f) => (
          <Pressable
            key={f.key}
            onPress={() => setTab(f.key)}
            className={`flex-1 py-2.5 rounded-full ${
              tab === f.key ? "bg-ink-900" : "bg-white border border-ink-100"
            }`}
          >
            <Text
              className={`text-center text-sm font-semibold ${
                tab === f.key ? "text-white" : "text-ink-700"
              }`}
            >
              {f.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {filtered.length === 0 ? (
        <EmptyState
          icon="bag-handle-outline"
          title="Nothing here yet"
          body={tab === "active" ? "You don't have any active rentals." : "Looks empty."}
        />
      ) : (
        filtered.map((b) => (
          <Card
            key={b.id}
            padding="md"
            className="mb-3"
            onPress={() => router.push(`/booking/${b.id}` as any)}
          >
            <View className="flex-row items-center justify-between mb-1.5">
              <Text className="text-ink-900 font-bold text-base flex-1" numberOfLines={1}>
                {b.item?.title ?? "Item"}
              </Text>
              <StatusPill status={b.status} />
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-ink-400 text-xs">{timeAgo(b.created_at)}</Text>
              <Text className="text-brand-600 font-bold">{inr(b.total_amount)}</Text>
            </View>
            {["commuter_assigned", "pickup_pending"].includes(b.status) && b.delivery_otp ? (
              <View className="mt-3 bg-brand-50 rounded-2xl p-3 flex-row items-center gap-2">
                <Ionicons name="key-outline" size={16} color="#2755F4" />
                <Text className="text-brand-700 text-xs font-semibold">
                  Share delivery OTP with commuter:{" "}
                  <Text className="font-mono font-bold">{b.delivery_otp}</Text>
                </Text>
              </View>
            ) : null}
          </Card>
        ))
      )}
    </Screen>
  );
}
