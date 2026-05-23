import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useState } from "react";
import { Alert, Image, Pressable, Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { KycRow } from "~/types/db";

const DOCS = [
  { key: "aadhaar", label: "Aadhaar" },
  { key: "pan", label: "PAN" },
  { key: "drivers_license", label: "Driver's licence" },
];

export default function Kyc() {
  const { userId, profile, refreshProfile } = useAuth();
  const [submissions, setSubmissions] = useState<KycRow[]>([]);
  const [docType, setDocType] = useState("aadhaar");
  const [docNumber, setDocNumber] = useState("");
  const [bank, setBank] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    const { data } = await supabase
      .from("kyc")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    setSubmissions((data ?? []) as KycRow[]);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function pick() {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return;
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.Images, quality: 0.6 });
    if (!r.canceled) setImageUri(r.assets[0].uri);
  }

  async function onSubmit() {
    if (!userId) return;
    if (!docNumber) {
      Alert.alert("Missing", "Enter the document number.");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("kyc").insert({
      user_id: userId,
      document_type: docType,
      document_number: docNumber,
      document_image: imageUri,
      bank_or_upi: bank,
      status: "pending",
    });
    if (!error) {
      await supabase.from("users").update({ kyc_status: "pending" }).eq("id", userId);
      await refreshProfile();
      setDocNumber("");
      setBank("");
      setImageUri(null);
      await load();
    }
    setSaving(false);
    if (error) Alert.alert("Couldn't submit", error.message);
  }

  return (
    <Screen>
      <Header title="KYC verification" subtitle="Unlock high-value rentals & tier 3" />

      <Card padding="lg" className="mb-4">
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-ink-400 text-xs font-semibold">Current status</Text>
            <View className="mt-1">
              <StatusPill status={profile?.kyc_status ?? "not_submitted"} />
            </View>
          </View>
          <Ionicons name="card" size={36} color="#2755F4" />
        </View>
      </Card>

      <Card padding="md" className="mb-4">
        <Text className="text-ink-900 font-bold mb-2">Submit document</Text>

        <Text className="text-ink-700 text-sm font-semibold mb-1.5">Document type</Text>
        <View className="flex-row gap-2 mb-3">
          {DOCS.map((d) => {
            const on = docType === d.key;
            return (
              <Pressable
                key={d.key}
                onPress={() => setDocType(d.key)}
                className={`px-3 py-2 rounded-full border ${
                  on ? "bg-ink-900 border-ink-900" : "bg-white border-ink-100"
                }`}
              >
                <Text className={`text-sm font-semibold ${on ? "text-white" : "text-ink-700"}`}>
                  {d.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Input
          label="Document number"
          value={docNumber}
          onChangeText={setDocNumber}
          placeholder="XXXX-XXXX-XXXX"
          autoCapitalize="characters"
        />
        <Input
          label="Bank account / UPI"
          value={bank}
          onChangeText={setBank}
          placeholder="name@upi or A/c number"
          hint="Required for payouts and deposit holds."
        />

        <Text className="text-ink-700 text-sm font-semibold mb-1.5">Document photo</Text>
        <Pressable
          onPress={pick}
          className="h-32 rounded-2xl border-2 border-dashed border-ink-200 items-center justify-center mb-4 overflow-hidden"
        >
          {imageUri ? (
            <Image source={{ uri: imageUri }} style={{ width: "100%", height: "100%" }} />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={28} color="#9AA4BD" />
              <Text className="text-ink-400 mt-2 text-sm font-semibold">Tap to upload</Text>
            </>
          )}
        </Pressable>

        <Button onPress={onSubmit} loading={saving}>
          Submit for review
        </Button>
      </Card>

      <Text className="text-ink-900 font-bold mb-2">Past submissions</Text>
      {submissions.length === 0 ? (
        <Card padding="md">
          <Text className="text-ink-400 text-sm">No submissions yet.</Text>
        </Card>
      ) : (
        submissions.map((s) => (
          <Card key={s.id} padding="md" className="mb-2">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-ink-900 font-semibold capitalize">{s.document_type}</Text>
                <Text className="text-ink-400 text-xs">{new Date(s.created_at).toLocaleString()}</Text>
                {s.admin_notes ? (
                  <Text className="text-ink-500 text-xs mt-1">{s.admin_notes}</Text>
                ) : null}
              </View>
              <StatusPill status={s.status} />
            </View>
          </Card>
        ))
      )}
    </Screen>
  );
}
