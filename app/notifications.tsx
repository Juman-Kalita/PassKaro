import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { NotificationRow } from "~/types/db";

export default function Notifications() {
  const { userId } = useAuth();
  const [list, setList] = useState<NotificationRow[]>([]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(50);
    setList((data ?? []) as NotificationRow[]);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function markRead(id: string) {
    await supabase.from("notifications").update({ read_status: true }).eq("id", id);
    load();
  }

  async function markAllRead() {
    if (!userId) return;
    await supabase
      .from("notifications")
      .update({ read_status: true })
      .eq("user_id", userId)
      .eq("read_status", false);
    load();
  }

  const unread = list.filter((n) => !n.read_status).length;

  return (
    <Screen onRefresh={load}>
      <Header
        title="Notifications"
        subtitle={unread ? `${unread} unread` : "All caught up"}
        right={
          unread ? (
            <Pressable onPress={markAllRead} className="px-3 py-1.5 rounded-full bg-white border border-ink-100">
              <Text className="text-ink-700 text-xs font-semibold">Mark all read</Text>
            </Pressable>
          ) : null
        }
      />
      {list.length === 0 ? (
        <EmptyState icon="notifications-outline" title="Nothing here yet" body="Updates about bookings will appear here." />
      ) : (
        list.map((n) => (
          <Pressable key={n.id} onPress={() => markRead(n.id)}>
            <Card
              padding="md"
              className={`mb-2 ${n.read_status ? "" : "border border-brand-200"}`}
            >
              <View className="flex-row items-start gap-3">
                <View
                  className={`w-9 h-9 rounded-2xl items-center justify-center ${
                    n.read_status ? "bg-ink-100" : "bg-brand-500"
                  }`}
                >
                  <Ionicons
                    name="notifications"
                    size={16}
                    color={n.read_status ? "#4A5470" : "#fff"}
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-ink-900 font-bold">{n.title}</Text>
                  {n.message ? (
                    <Text className="text-ink-500 text-sm mt-0.5">{n.message}</Text>
                  ) : null}
                  <Text className="text-ink-400 text-xs mt-1">{timeAgo(n.created_at)}</Text>
                </View>
                {!n.read_status ? <View className="w-2 h-2 rounded-full bg-brand-500" /> : null}
              </View>
            </Card>
          </Pressable>
        ))
      )}
    </Screen>
  );
}
