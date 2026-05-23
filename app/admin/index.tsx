import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Card } from "~/components/Card";
import { Screen } from "~/components/Screen";
import { ActionTile, StatTile } from "~/components/Tile";
import { inr } from "~/lib/format";
import { supabase } from "~/lib/supabase";

export default function AdminDash() {
  const router = useRouter();
  const [stats, setStats] = useState({
    users: 0,
    activeUsers: 0,
    items: 0,
    activeBookings: 0,
    completedBookings: 0,
    revenue: 0,
    pendingKyc: 0,
    openDisputes: 0,
    damageReserve: 0,
  });

  const load = useCallback(async () => {
    const [
      { count: users },
      { count: activeUsers },
      { count: items },
      { count: activeBookings },
      { count: completedBookings },
      { data: bookingsForRevenue },
      { count: pendingKyc },
      { count: openDisputes },
      { data: waiver },
    ] = await Promise.all([
      supabase.from("users").select("*", { count: "exact", head: true }),
      supabase.from("users").select("*", { count: "exact", head: true }).eq("account_status", "active"),
      supabase.from("items").select("*", { count: "exact", head: true }),
      supabase
        .from("bookings")
        .select("*", { count: "exact", head: true })
        .in("status", [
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
        ]),
      supabase.from("bookings").select("*", { count: "exact", head: true }).eq("status", "completed"),
      supabase.from("bookings").select("platform_fee, service_fee, logistics_margin").eq("status", "completed"),
      supabase.from("kyc").select("*", { count: "exact", head: true }).eq("status", "pending"),
      supabase.from("disputes").select("*", { count: "exact", head: true }).in("status", ["open", "investigating"]),
      supabase.from("bookings").select("damage_waiver_fee").gt("damage_waiver_fee", 0),
    ]);
    const revenue = (bookingsForRevenue ?? []).reduce(
      (s: number, b: any) =>
        s + Number(b.platform_fee ?? 0) + Number(b.service_fee ?? 0) + Number(b.logistics_margin ?? 0),
      0
    );
    const damageReserve = (waiver ?? []).reduce((s: number, b: any) => s + Number(b.damage_waiver_fee ?? 0), 0);
    setStats({
      users: users ?? 0,
      activeUsers: activeUsers ?? 0,
      items: items ?? 0,
      activeBookings: activeBookings ?? 0,
      completedBookings: completedBookings ?? 0,
      revenue,
      pendingKyc: pendingKyc ?? 0,
      openDisputes: openDisputes ?? 0,
      damageReserve,
    });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen onRefresh={load}>
      <View className="flex-row items-center justify-between mb-4">
        <View>
          <Text className="text-ink-900 text-2xl font-bold tracking-tight">Admin</Text>
          <Text className="text-ink-400 text-sm">Platform control room</Text>
        </View>
        <View className="bg-ink-900 px-3 py-1.5 rounded-full">
          <Text className="text-white text-xs font-bold">LIVE</Text>
        </View>
      </View>

      <View className="flex-row gap-3 mb-3">
        <StatTile label="Total revenue" value={inr(stats.revenue)} icon="cash" tone="trust" />
        <StatTile label="Damage reserve" value={inr(stats.damageReserve)} icon="shield" tone="warn" />
      </View>
      <View className="flex-row gap-3 mb-3">
        <StatTile label="Total users" value={stats.users} icon="people" tone="brand" />
        <StatTile label="Active items" value={stats.items} icon="cube" tone="dark" />
      </View>
      <View className="flex-row gap-3 mb-5">
        <StatTile label="Active bookings" value={stats.activeBookings} icon="bag-handle" tone="brand" />
        <StatTile label="Completed" value={stats.completedBookings} icon="checkmark-done" tone="trust" />
      </View>

      <Text className="text-ink-900 font-bold mb-2">Manage</Text>
      <View className="flex-row gap-3 mb-3">
        <ActionTile label="Users" icon="people-outline" onPress={() => router.push("/admin/users" as any)} />
        <ActionTile label="Items" icon="cube-outline" onPress={() => router.push("/admin/items" as any)} />
        <ActionTile label="Bookings" icon="bag-handle-outline" onPress={() => router.push("/admin/bookings" as any)} />
      </View>
      <View className="flex-row gap-3 mb-5">
        <ActionTile
          label={`KYC · ${stats.pendingKyc}`}
          icon="card-outline"
          onPress={() => router.push("/admin/kyc" as any)}
        />
        <ActionTile
          label={`Disputes · ${stats.openDisputes}`}
          icon="alert-circle-outline"
          onPress={() => router.push("/admin/disputes" as any)}
        />
        <ActionTile
          label="Categories"
          icon="grid-outline"
          onPress={() => router.push("/admin/categories" as any)}
        />
      </View>

      {stats.openDisputes > 0 ? (
        <Card padding="md" className="mb-3 border-l-4 border-l-danger-500">
          <View className="flex-row items-center gap-2">
            <Ionicons name="warning" size={18} color="#DC2626" />
            <Text className="text-ink-900 font-bold">{stats.openDisputes} open disputes</Text>
          </View>
          <Text className="text-ink-500 text-sm mt-1">Pending action from the trust team.</Text>
        </Card>
      ) : null}

      {stats.pendingKyc > 0 ? (
        <Card padding="md" className="mb-3 border-l-4 border-l-warn-500">
          <View className="flex-row items-center gap-2">
            <Ionicons name="time" size={18} color="#D97706" />
            <Text className="text-ink-900 font-bold">{stats.pendingKyc} KYC submissions to review</Text>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}
