import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { CommuterRouteRow } from "~/types/db";

const DAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
const TRANSPORT = [
  { key: "walking", icon: "walk-outline" as const, label: "Walk" },
  { key: "cycle", icon: "bicycle-outline" as const, label: "Cycle" },
  { key: "bike", icon: "speedometer-outline" as const, label: "Bike" },
  { key: "transit", icon: "bus-outline" as const, label: "Transit" },
];

export default function Routes() {
  const { userId } = useAuth();
  const [routes, setRoutes] = useState<CommuterRouteRow[]>([]);
  const [startAddr, setStartAddr] = useState("");
  const [endAddr, setEndAddr] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("18:00");
  const [maxDetour, setMaxDetour] = useState("2");
  const [transport, setTransport] = useState("walking");
  const [days, setDays] = useState<Set<string>>(new Set(["mon", "tue", "wed", "thu", "fri"]));
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("commuter_routes")
      .select("*")
      .eq("commuter_id", userId)
      .order("created_at", { ascending: false });
    setRoutes((data ?? []) as CommuterRouteRow[]);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function addRoute() {
    if (!userId) return;
    if (!startAddr || !endAddr) {
      Alert.alert("Add addresses", "Enter both start and end addresses.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("commuter_routes").insert({
      commuter_id: userId,
      start_address: startAddr,
      end_address: endAddr,
      usual_start_time: startTime,
      usual_end_time: endTime,
      max_detour_km: Number(maxDetour) || 2,
      transport_type: transport,
      available_days: Array.from(days),
      is_active: true,
    });
    setSaving(false);
    if (error) return Alert.alert("Couldn't save", error.message);
    setStartAddr("");
    setEndAddr("");
    await load();
  }

  async function toggleActive(r: CommuterRouteRow) {
    await supabase.from("commuter_routes").update({ is_active: !r.is_active }).eq("id", r.id);
    await load();
  }

  return (
    <Screen>
      <Header title="My delivery routes" subtitle="Add the routes you usually travel" />

      <Card padding="md" className="mb-5">
        <Text className="text-ink-900 font-bold mb-2">New route</Text>
        <Input label="Start address" value={startAddr} onChangeText={setStartAddr} placeholder="Home" />
        <Input label="End address" value={endAddr} onChangeText={setEndAddr} placeholder="College / Office" />
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Input label="Start time" value={startTime} onChangeText={setStartTime} placeholder="09:00" />
          </View>
          <View className="flex-1">
            <Input label="End time" value={endTime} onChangeText={setEndTime} placeholder="18:00" />
          </View>
        </View>
        <Input label="Max detour (km)" value={maxDetour} onChangeText={setMaxDetour} keyboardType="numeric" />

        <Text className="text-ink-700 text-sm font-semibold mb-1.5">Transport</Text>
        <View className="flex-row gap-2 mb-4">
          {TRANSPORT.map((t) => {
            const on = transport === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setTransport(t.key)}
                className={`flex-1 py-3 rounded-2xl items-center border ${
                  on ? "bg-brand-500 border-brand-500" : "bg-white border-ink-100"
                }`}
              >
                <Ionicons name={t.icon} size={18} color={on ? "#fff" : "#4A5470"} />
                <Text className={`text-xs font-semibold mt-1 ${on ? "text-white" : "text-ink-700"}`}>
                  {t.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text className="text-ink-700 text-sm font-semibold mb-1.5">Available days</Text>
        <View className="flex-row flex-wrap gap-2 mb-4">
          {DAYS.map((d) => {
            const on = days.has(d);
            return (
              <Pressable
                key={d}
                onPress={() => {
                  const next = new Set(days);
                  if (on) next.delete(d);
                  else next.add(d);
                  setDays(next);
                }}
                className={`w-12 h-12 rounded-full items-center justify-center border ${
                  on ? "bg-ink-900 border-ink-900" : "bg-white border-ink-100"
                }`}
              >
                <Text className={`text-xs font-bold ${on ? "text-white" : "text-ink-700"}`}>
                  {d.toUpperCase()}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Button onPress={addRoute} loading={saving}>
          Add route
        </Button>
      </Card>

      <Text className="text-ink-900 font-bold mb-2">Saved routes</Text>
      {routes.length === 0 ? (
        <EmptyState icon="map-outline" title="No routes yet" body="Add a route to see matching jobs." />
      ) : (
        routes.map((r) => (
          <Card key={r.id} padding="md" className="mb-2">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-3">
                <Text className="text-ink-900 font-bold">
                  {r.start_address} → {r.end_address}
                </Text>
                <Text className="text-ink-400 text-xs mt-1">
                  {r.usual_start_time?.slice(0, 5)} – {r.usual_end_time?.slice(0, 5)} · {r.transport_type} ·{" "}
                  {r.max_detour_km} km detour
                </Text>
                <View className="flex-row flex-wrap gap-1 mt-2">
                  {r.available_days.map((d) => (
                    <Badge key={d} tone="neutral">
                      {d.toUpperCase()}
                    </Badge>
                  ))}
                </View>
              </View>
              <Pressable
                onPress={() => toggleActive(r)}
                className={`px-3 py-1.5 rounded-full ${
                  r.is_active ? "bg-trust-100" : "bg-ink-100"
                }`}
              >
                <Text className={`text-xs font-semibold ${r.is_active ? "text-trust-700" : "text-ink-600"}`}>
                  {r.is_active ? "Active" : "Paused"}
                </Text>
              </Pressable>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
