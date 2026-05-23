import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { EmptyState } from "~/components/EmptyState";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { inr, timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { WalletTxnRow } from "~/types/db";

export default function Wallet() {
  const { userId } = useAuth();
  const [txns, setTxns] = useState<WalletTxnRow[]>([]);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("wallet_transactions")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    setTxns((data ?? []) as WalletTxnRow[]);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  const credit = txns
    .filter((t) => t.type === "credit" || t.type === "release")
    .reduce((s, t) => s + Number(t.amount), 0);
  const debit = txns.filter((t) => t.type === "debit").reduce((s, t) => s + Number(t.amount), 0);
  const hold = txns.filter((t) => t.type === "hold").reduce((s, t) => s + Number(t.amount), 0);

  return (
    <Screen onRefresh={load}>
      <Header title="Wallet" subtitle="Earnings, payouts & deposits" />

      <Card padding="lg" tone="dark" className="mb-4">
        <Text className="text-ink-300 text-sm">Available balance</Text>
        <Text className="text-white text-4xl font-bold mt-1">{inr(credit - debit)}</Text>
        <View className="flex-row gap-3 mt-4">
          <View className="flex-1 bg-white/10 rounded-2xl p-3">
            <Text className="text-ink-300 text-xs">Earned</Text>
            <Text className="text-white font-bold">{inr(credit)}</Text>
          </View>
          <View className="flex-1 bg-white/10 rounded-2xl p-3">
            <Text className="text-ink-300 text-xs">Spent</Text>
            <Text className="text-white font-bold">{inr(debit)}</Text>
          </View>
          <View className="flex-1 bg-white/10 rounded-2xl p-3">
            <Text className="text-ink-300 text-xs">On hold</Text>
            <Text className="text-white font-bold">{inr(hold)}</Text>
          </View>
        </View>
      </Card>

      <Text className="text-ink-900 font-bold mb-2">Transactions</Text>
      {txns.length === 0 ? (
        <EmptyState
          icon="wallet-outline"
          title="No transactions yet"
          body="Book or list an item to see activity here."
        />
      ) : (
        txns.map((t) => (
          <Card key={t.id} padding="md" className="mb-2">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3 flex-1">
                <View
                  className={`w-10 h-10 rounded-2xl items-center justify-center ${
                    t.type === "credit" || t.type === "release"
                      ? "bg-trust-100"
                      : t.type === "hold"
                      ? "bg-amber-100"
                      : "bg-red-50"
                  }`}
                >
                  <Ionicons
                    name={
                      t.type === "credit" || t.type === "release"
                        ? "arrow-down"
                        : t.type === "hold"
                        ? "pause"
                        : "arrow-up"
                    }
                    size={18}
                    color={
                      t.type === "credit" || t.type === "release"
                        ? "#059669"
                        : t.type === "hold"
                        ? "#D97706"
                        : "#DC2626"
                    }
                  />
                </View>
                <View className="flex-1">
                  <Text className="text-ink-900 font-semibold" numberOfLines={1}>
                    {t.description ?? t.type}
                  </Text>
                  <Text className="text-ink-400 text-xs">{timeAgo(t.created_at)}</Text>
                </View>
              </View>
              <View className="items-end">
                <Text
                  className={`font-bold ${
                    t.type === "credit" || t.type === "release"
                      ? "text-trust-700"
                      : t.type === "hold"
                      ? "text-amber-700"
                      : "text-ink-900"
                  }`}
                >
                  {t.type === "debit" ? "-" : "+"}
                  {inr(t.amount)}
                </Text>
                <Badge tone="neutral">{t.type}</Badge>
              </View>
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
