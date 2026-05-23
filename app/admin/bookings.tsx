import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { inr, timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import type { BookingRow, ItemRow } from "~/types/db";

type Row = BookingRow & { item?: Pick<ItemRow, "title"> };

const TABS = ["all", "active", "completed", "disputed"] as const;

export default function AdminBookings() {
  const router = useRouter();
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");
  const [rows, setRows] = useState<Row[]>([]);

  const load = useCallback(async () => {
    let q = supabase
      .from("bookings")
      .select("*, item:items(title)")
      .order("created_at", { ascending: false })
      .limit(100);
    if (tab === "active") q = q.not("status", "in", "(completed,cancelled,disputed,returned)");
    if (tab === "completed") q = q.eq("status", "completed");
    if (tab === "disputed") q = q.eq("status", "disputed");
    const { data } = await q;
    setRows((data ?? []) as Row[]);
  }, [tab]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen onRefresh={load}>
      <Header title="Bookings" subtitle={`${rows.length} rows`} />
      <View className="flex-row gap-2 mb-3">
        {TABS.map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            className={`flex-1 py-2 rounded-full ${tab === t ? "bg-ink-900" : "bg-white border border-ink-100"}`}
          >
            <Text className={`text-xs font-semibold text-center capitalize ${tab === t ? "text-white" : "text-ink-700"}`}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>
      {rows.map((b) => (
        <Card
          key={b.id}
          padding="md"
          className="mb-2"
          onPress={() => router.push(`/booking/${b.id}` as any)}
        >
          <View className="flex-row items-start justify-between">
            <View className="flex-1 pr-2">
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
      ))}
    </Screen>
  );
}
