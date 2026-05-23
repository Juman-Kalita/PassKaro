import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { inr } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import type { ItemRow } from "~/types/db";

export default function AdminItems() {
  const [items, setItems] = useState<ItemRow[]>([]);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    let query = supabase.from("items").select("*").order("created_at", { ascending: false }).limit(100);
    if (q) query = query.ilike("title", `%${q}%`);
    const { data } = await query;
    setItems((data ?? []) as ItemRow[]);
  }, [q]);

  useEffect(() => {
    load();
  }, [load]);

  async function suspend(id: string) {
    await supabase.from("items").update({ status: "suspended", is_paused: true }).eq("id", id);
    await load();
  }

  return (
    <Screen onRefresh={load}>
      <Header title="Items" subtitle={`${items.length} loaded`} />
      <Input
        placeholder="Search title…"
        value={q}
        onChangeText={setQ}
        icon={<Ionicons name="search-outline" size={18} color="#9AA4BD" />}
      />
      {items.map((it) => (
        <Card key={it.id} padding="md" className="mb-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 pr-2">
              <Text className="text-ink-900 font-bold" numberOfLines={1}>
                {it.title}
              </Text>
              <Text className="text-ink-400 text-xs">Value {inr(it.item_value)} · Daily {inr(it.daily_price)}</Text>
              <View className="flex-row gap-1 mt-1">
                <StatusPill status={it.status} />
                {it.high_value ? <Badge tone="dark">High value</Badge> : null}
              </View>
            </View>
            <Pressable
              onPress={() =>
                Alert.alert("Suspend item?", "Hide this from browse.", [
                  { text: "Cancel" },
                  { text: "Suspend", style: "destructive", onPress: () => suspend(it.id) },
                ])
              }
              className="bg-red-50 px-3 py-2 rounded-full"
            >
              <Text className="text-danger-600 text-xs font-semibold">Suspend</Text>
            </Pressable>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
