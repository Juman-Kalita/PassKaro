import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { Screen } from "~/components/Screen";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";

const REASONS = [
  "damaged item",
  "late delivery",
  "missing item",
  "fake listing",
  "wrong item",
  "payment issue",
  "no return",
];

export default function NewDispute() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const { userId } = useAuth();
  const [reason, setReason] = useState(REASONS[0]);
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  async function onSubmit() {
    if (!userId || !bookingId) return;
    if (!description) {
      Alert.alert("Add details", "Tell us what happened so we can resolve it.");
      return;
    }
    setSaving(true);
    const { data: booking } = await supabase
      .from("bookings")
      .select("owner_id, renter_id, commuter_id")
      .eq("id", bookingId)
      .maybeSingle();
    const against = booking
      ? [booking.owner_id, booking.renter_id, booking.commuter_id].find((id) => id && id !== userId)
      : null;
    const { error } = await supabase.from("disputes").insert({
      booking_id: bookingId,
      raised_by: userId,
      against_user_id: against,
      reason,
      description,
      status: "open",
    });
    if (!error) {
      await supabase.from("bookings").update({ status: "disputed" }).eq("id", bookingId);
    }
    setSaving(false);
    if (error) return Alert.alert("Couldn't file", error.message);
    router.replace(`/booking/${bookingId}` as any);
  }

  return (
    <Screen>
      <Header title="Report a problem" subtitle="We'll review within 24 hours" />

      <Text className="text-ink-700 text-sm font-semibold mb-2">Reason</Text>
      <View className="flex-row flex-wrap gap-2 mb-4">
        {REASONS.map((r) => {
          const on = reason === r;
          return (
            <Pressable
              key={r}
              onPress={() => setReason(r)}
              className={`px-3 py-2 rounded-full border ${
                on ? "bg-danger-500 border-danger-500" : "bg-white border-ink-100"
              }`}
            >
              <Text className={`text-sm font-semibold capitalize ${on ? "text-white" : "text-ink-700"}`}>
                {r}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Input
        label="What happened?"
        value={description}
        onChangeText={setDescription}
        multiline
        numberOfLines={6}
        placeholder="Describe the issue, dates, anything we should know…"
      />

      <Card padding="md" tone="tinted" className="mb-5">
        <Text className="text-brand-700 text-xs font-semibold">What happens next</Text>
        <Text className="text-ink-700 text-sm mt-1">
          Booking will be marked as Disputed. Our trust team will contact you and may freeze the
          deposit until resolved.
        </Text>
      </Card>

      <Button onPress={onSubmit} loading={saving} variant="danger" size="lg">
        File dispute
      </Button>
    </Screen>
  );
}
