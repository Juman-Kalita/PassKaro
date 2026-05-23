import { Ionicons } from "@expo/vector-icons";
import { useCallback, useEffect, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { supabase } from "~/lib/supabase";
import type { CategoryRow } from "~/types/db";

export default function AdminCategories() {
  const [rows, setRows] = useState<CategoryRow[]>([]);
  const [name, setName] = useState("");
  const [icon, setIcon] = useState("");
  const [desc, setDesc] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from("categories").select("*").order("name");
    setRows((data ?? []) as CategoryRow[]);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    if (!name) return Alert.alert("Add a name.");
    setSaving(true);
    await supabase.from("categories").insert({ name, icon, description: desc });
    setSaving(false);
    setName("");
    setIcon("");
    setDesc("");
    await load();
  }

  async function remove(id: string) {
    await supabase.from("categories").delete().eq("id", id);
    await load();
  }

  return (
    <Screen onRefresh={load}>
      <Header title="Categories" subtitle={`${rows.length} live`} />

      <Card padding="md" className="mb-4">
        <Text className="text-ink-900 font-bold mb-2">Add category</Text>
        <Input label="Name" value={name} onChangeText={setName} placeholder="Music gear" />
        <Input label="Ionicon name" value={icon} onChangeText={setIcon} placeholder="musical-notes" />
        <Input label="Description" value={desc} onChangeText={setDesc} placeholder="Guitars, mics, mixers…" />
        <Button onPress={add} loading={saving}>
          Add
        </Button>
      </Card>

      {rows.map((c) => (
        <Card key={c.id} padding="md" className="mb-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-3 flex-1">
              {c.icon ? (
                <View className="w-10 h-10 rounded-2xl bg-brand-50 items-center justify-center">
                  <Ionicons name={c.icon as any} size={18} color="#2755F4" />
                </View>
              ) : null}
              <View className="flex-1">
                <Text className="text-ink-900 font-bold">{c.name}</Text>
                <Text className="text-ink-400 text-xs">{c.description}</Text>
              </View>
            </View>
            <Pressable
              onPress={() =>
                Alert.alert("Delete?", `Remove ${c.name}?`, [
                  { text: "Cancel" },
                  { text: "Delete", style: "destructive", onPress: () => remove(c.id) },
                ])
              }
            >
              <Ionicons name="trash-outline" size={18} color="#DC2626" />
            </Pressable>
          </View>
        </Card>
      ))}
    </Screen>
  );
}
