import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, Text, View } from "react-native";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { supabase } from "~/lib/supabase";
import type { DisputeRow } from "~/types/db";

export default function DisputeDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [d, setD] = useState<DisputeRow | null>(null);

  useEffect(() => {
    if (!id) return;
    supabase
      .from("disputes")
      .select("*")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => setD(data as DisputeRow | null));
  }, [id]);

  if (!d) {
    return (
      <View className="flex-1 items-center justify-center bg-ink-50">
        <ActivityIndicator color="#2755F4" />
      </View>
    );
  }

  return (
    <Screen>
      <Header title="Dispute" subtitle={`#${d.id.slice(0, 8).toUpperCase()}`} />
      <Card padding="lg" className="mb-4">
        <View className="flex-row items-center justify-between mb-2">
          <Text className="text-ink-900 font-bold capitalize">{d.reason}</Text>
          <StatusPill status={d.status} />
        </View>
        <Text className="text-ink-500 leading-5">{d.description}</Text>
      </Card>

      {d.admin_notes ? (
        <Card padding="md" tone="tinted" className="mb-3">
          <View className="flex-row items-center gap-2 mb-1">
            <Ionicons name="shield-checkmark" size={16} color="#1B3FCC" />
            <Text className="text-brand-700 font-bold">Admin update</Text>
          </View>
          <Text className="text-ink-700 text-sm">{d.admin_notes}</Text>
        </Card>
      ) : null}

      {d.resolution ? (
        <Card padding="md" className="mb-3">
          <Text className="text-trust-700 font-bold mb-1">Resolution</Text>
          <Text className="text-ink-700 text-sm">{d.resolution}</Text>
        </Card>
      ) : null}
    </Screen>
  );
}
