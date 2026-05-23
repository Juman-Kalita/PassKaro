import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { DisputeRow } from "~/types/db";

export default function AdminDisputes() {
  const { userId } = useAuth();
  const [rows, setRows] = useState<DisputeRow[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("disputes")
      .select("*")
      .in("status", ["open", "investigating"])
      .order("created_at", { ascending: false });
    setRows((data ?? []) as DisputeRow[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(id: string, status: "investigating" | "resolved" | "rejected") {
    if (!userId) return;
    const updates: any = { status };
    if (notes[id]) updates.admin_notes = notes[id];
    if (status === "resolved") updates.resolution = notes[id] || "Resolved.";
    await supabase.from("disputes").update(updates).eq("id", id);
    await supabase.from("admin_logs").insert({
      admin_id: userId,
      action: `dispute_${status}`,
      target_type: "dispute",
      target_id: id,
      notes: notes[id],
    });
    await load();
  }

  return (
    <Screen onRefresh={load}>
      <Header title="Disputes" subtitle={`${rows.length} open`} />
      {rows.length === 0 ? (
        <EmptyState icon="happy-outline" title="No open disputes" body="Trust team has a clear queue." />
      ) : (
        rows.map((d) => (
          <Card key={d.id} padding="md" className="mb-2">
            <View className="flex-row items-center justify-between mb-2">
              <Text className="text-ink-900 font-bold capitalize">{d.reason}</Text>
              <StatusPill status={d.status} />
            </View>
            <Text className="text-ink-500 text-sm">{d.description}</Text>
            <Input
              placeholder="Add admin notes / resolution…"
              value={notes[d.id] ?? ""}
              onChangeText={(t) => setNotes({ ...notes, [d.id]: t })}
            />
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setStatus(d.id, "investigating")}
                className="flex-1 py-2.5 rounded-full bg-amber-100 items-center"
              >
                <Text className="text-amber-700 text-xs font-bold">Investigating</Text>
              </Pressable>
              <Pressable
                onPress={() => setStatus(d.id, "resolved")}
                className="flex-1 py-2.5 rounded-full bg-trust-500 items-center"
              >
                <Text className="text-white text-xs font-bold">Resolve</Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  Alert.alert("Reject?", "Mark this dispute as invalid.", [
                    { text: "Cancel" },
                    { text: "Reject", style: "destructive", onPress: () => setStatus(d.id, "rejected") },
                  ])
                }
                className="flex-1 py-2.5 rounded-full bg-red-50 items-center"
              >
                <Text className="text-danger-600 text-xs font-bold">Reject</Text>
              </Pressable>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
