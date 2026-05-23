import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Avatar } from "~/components/Avatar";
import { Badge } from "~/components/Badge";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { supabase } from "~/lib/supabase";
import type { AccountStatus, UserRow } from "~/types/db";

export default function AdminUsers() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [q, setQ] = useState("");

  const load = useCallback(async () => {
    let query = supabase.from("users").select("*").order("created_at", { ascending: false }).limit(100);
    if (q) query = query.or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%`);
    const { data } = await query;
    setUsers((data ?? []) as UserRow[]);
  }, [q]);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(u: UserRow, status: AccountStatus) {
    await supabase.from("users").update({ account_status: status }).eq("id", u.id);
    await load();
  }

  return (
    <Screen onRefresh={load}>
      <Header title="Users" subtitle={`${users.length} loaded`} />
      <Input
        placeholder="Search name, email, phone…"
        value={q}
        onChangeText={setQ}
        icon={<Ionicons name="search-outline" size={18} color="#9AA4BD" />}
      />

      {users.map((u) => (
        <Card key={u.id} padding="md" className="mb-2">
          <View className="flex-row items-center gap-3">
            <Avatar uri={u.profile_image} name={u.full_name} />
            <View className="flex-1">
              <Text className="text-ink-900 font-bold">{u.full_name ?? "—"}</Text>
              <Text className="text-ink-400 text-xs">{u.email}</Text>
              <View className="flex-row gap-1 mt-1">
                <Badge tone="brand">{u.primary_role}</Badge>
                <StatusPill status={u.kyc_status} />
                <StatusPill status={u.account_status} />
              </View>
            </View>
          </View>
          <View className="flex-row gap-2 mt-3">
            {u.account_status !== "active" ? (
              <Pressable
                onPress={() => setStatus(u, "active")}
                className="flex-1 py-2.5 rounded-full bg-trust-100 items-center"
              >
                <Text className="text-trust-700 text-xs font-semibold">Activate</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={() => setStatus(u, "restricted")}
                className="flex-1 py-2.5 rounded-full bg-amber-100 items-center"
              >
                <Text className="text-amber-700 text-xs font-semibold">Restrict</Text>
              </Pressable>
            )}
            <Pressable
              onPress={() =>
                Alert.alert("Suspend?", `Suspend ${u.full_name}?`, [
                  { text: "Cancel" },
                  { text: "Suspend", style: "destructive", onPress: () => setStatus(u, "suspended") },
                ])
              }
              className="flex-1 py-2.5 rounded-full bg-red-50 items-center"
            >
              <Text className="text-danger-600 text-xs font-semibold">Suspend</Text>
            </Pressable>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
