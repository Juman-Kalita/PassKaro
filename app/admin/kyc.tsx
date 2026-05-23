import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Avatar } from "~/components/Avatar";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { KycRow, UserRow } from "~/types/db";

type Row = KycRow & { user?: UserRow };

export default function AdminKyc() {
  const { userId } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("kyc")
      .select("*, user:users(*)")
      .eq("status", "pending")
      .order("created_at", { ascending: false });
    setRows((data ?? []) as Row[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function review(row: Row, approve: boolean) {
    if (!userId) return;
    await supabase
      .from("kyc")
      .update({ status: approve ? "approved" : "rejected" })
      .eq("id", row.id);
    await supabase
      .from("users")
      .update({ kyc_status: approve ? "approved" : "rejected" })
      .eq("id", row.user_id);
    await supabase.from("admin_logs").insert({
      admin_id: userId,
      action: approve ? "kyc_approve" : "kyc_reject",
      target_type: "kyc",
      target_id: row.id,
    });
    await load();
  }

  return (
    <Screen onRefresh={load}>
      <Header title="KYC review" subtitle={`${rows.length} pending`} />
      {rows.length === 0 ? (
        <EmptyState icon="shield-checkmark-outline" title="Nothing pending" body="All caught up." />
      ) : (
        rows.map((r) => (
          <Card key={r.id} padding="md" className="mb-2">
            <View className="flex-row items-center gap-3 mb-3">
              <Avatar uri={r.user?.profile_image} name={r.user?.full_name} />
              <View className="flex-1">
                <Text className="text-ink-900 font-bold">{r.user?.full_name ?? "—"}</Text>
                <Text className="text-ink-400 text-xs">{r.user?.email}</Text>
              </View>
              <StatusPill status={r.status} />
            </View>
            <Text className="text-ink-700 text-sm">
              <Text className="font-bold capitalize">{r.document_type}: </Text>
              {r.document_number}
            </Text>
            {r.bank_or_upi ? (
              <Text className="text-ink-500 text-xs mt-0.5">Bank/UPI: {r.bank_or_upi}</Text>
            ) : null}
            <View className="flex-row gap-2 mt-3">
              <Pressable
                onPress={() => review(r, true)}
                className="flex-1 py-2.5 rounded-full bg-trust-500 items-center"
              >
                <Text className="text-white text-sm font-bold">Approve</Text>
              </Pressable>
              <Pressable
                onPress={() => review(r, false)}
                className="flex-1 py-2.5 rounded-full bg-red-50 items-center"
              >
                <Text className="text-danger-600 text-sm font-bold">Reject</Text>
              </Pressable>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
