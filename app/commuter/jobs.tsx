import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { inr, timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { BookingRow, ItemRow } from "~/types/db";

type Job = BookingRow & { item?: Pick<ItemRow, "title" | "address"> };

export default function JobHistory() {
  const { userId } = useAuth();
  const [jobs, setJobs] = useState<Job[]>([]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("bookings")
      .select("*, item:items(title, address)")
      .eq("commuter_id", userId)
      .order("created_at", { ascending: false });
    setJobs((data ?? []) as Job[]);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <Screen>
      <Header title="Job history" subtitle={`${jobs.length} jobs total`} />
      {jobs.length === 0 ? (
        <EmptyState icon="time-outline" title="No jobs yet" body="Your delivery history will show here." />
      ) : (
        jobs.map((j) => (
          <Card key={j.id} padding="md" className="mb-2">
            <View className="flex-row items-start justify-between">
              <View className="flex-1 pr-2">
                <Text className="text-ink-900 font-bold" numberOfLines={1}>
                  {j.item?.title ?? "Item"}
                </Text>
                <Text className="text-ink-400 text-xs">{timeAgo(j.created_at)}</Text>
              </View>
              <View className="items-end">
                <Text className="text-trust-700 font-bold">{inr(j.commuter_fee)}</Text>
                <StatusPill status={j.status} />
              </View>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
