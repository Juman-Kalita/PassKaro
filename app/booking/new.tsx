import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { inr } from "~/lib/format";
import { computePrice } from "~/lib/pricing";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";
import type { ItemRow, PlatformSettings } from "~/types/db";

const DURATIONS = [
  { key: 4, label: "4 hours" },
  { key: 12, label: "12 hours" },
  { key: 24, label: "1 day" },
  { key: 72, label: "3 days" },
  { key: 168, label: "1 week" },
];

export default function NewBooking() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const router = useRouter();
  const { userId } = useAuth();
  const [item, setItem] = useState<ItemRow | null>(null);
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [hours, setHours] = useState(24);
  const [waiver, setWaiver] = useState(false);
  const [saving, setSaving] = useState(false);
  const [startAt] = useState(() => new Date());

  useEffect(() => {
    if (!itemId) return;
    (async () => {
      const [{ data: it }, { data: s }] = await Promise.all([
        supabase.from("items").select("*").eq("id", itemId).maybeSingle(),
        supabase.from("platform_settings").select("*").eq("id", 1).maybeSingle(),
      ]);
      setItem(it as ItemRow | null);
      setSettings(s as PlatformSettings | null);
    })();
  }, [itemId]);

  const endAt = useMemo(() => new Date(startAt.getTime() + hours * 36e5), [startAt, hours]);

  const breakdown = useMemo(() => {
    if (!item || !settings) return null;
    return computePrice(item, startAt, endAt, settings, { distanceKm: 2, damageWaiver: waiver });
  }, [item, settings, hours, waiver, endAt, startAt]);

  if (!item || !settings || !breakdown) {
    return (
      <Screen>
        <Header title="Booking" />
        <Text className="text-ink-400 text-sm">Loading…</Text>
      </Screen>
    );
  }

  async function onConfirm() {
    if (!userId) return;
    if (!item || !settings || !breakdown) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("bookings")
      .insert({
        item_id: item.id,
        owner_id: item.owner_id,
        renter_id: userId,
        start_time: startAt.toISOString(),
        end_time: endAt.toISOString(),
        rental_price: breakdown.rentalPrice,
        platform_fee: breakdown.platformFee,
        service_fee: breakdown.serviceFee,
        delivery_fee: breakdown.deliveryFee,
        commuter_fee: breakdown.commuterFee,
        logistics_margin: breakdown.logisticsMargin,
        deposit_amount: breakdown.deposit,
        damage_waiver_fee: breakdown.damageWaiverFee,
        total_amount: breakdown.total,
        status: "pending_owner_approval",
        payment_status: "pending",
      })
      .select("id")
      .single();
    setSaving(false);
    if (error || !data) {
      Alert.alert("Couldn't create booking", error?.message ?? "Unknown error");
      return;
    }
    router.replace({
      pathname: "/payment",
      params: { bookingId: data.id, amount: String(breakdown.total) },
    } as any);
  }

  return (
    <Screen>
      <Header title="Confirm booking" subtitle={item.title} />

      <Text className="text-ink-700 font-semibold mb-2">Rental duration</Text>
      <View className="flex-row flex-wrap gap-2 mb-5">
        {DURATIONS.map((d) => (
          <Pressable
            key={d.key}
            onPress={() => setHours(d.key)}
            className={`px-4 py-2.5 rounded-full border ${
              hours === d.key ? "bg-ink-900 border-ink-900" : "bg-white border-ink-100"
            }`}
          >
            <Text className={`font-semibold text-sm ${hours === d.key ? "text-white" : "text-ink-700"}`}>
              {d.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <Card padding="md" className="mb-4">
        <Text className="text-ink-400 text-xs font-semibold uppercase tracking-widest mb-2">
          Schedule
        </Text>
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-ink-400 text-xs">Start</Text>
            <Text className="text-ink-900 font-semibold">{startAt.toLocaleString()}</Text>
          </View>
          <Ionicons name="arrow-forward" size={16} color="#9AA4BD" />
          <View>
            <Text className="text-ink-400 text-xs">End</Text>
            <Text className="text-ink-900 font-semibold">{endAt.toLocaleString()}</Text>
          </View>
        </View>
      </Card>

      <Pressable
        onPress={() => setWaiver((w) => !w)}
        className={`p-4 rounded-3xl border-2 mb-5 ${
          waiver ? "bg-trust-50 border-trust-500" : "bg-white border-ink-100"
        }`}
      >
        <View className="flex-row items-start gap-3">
          <View className="w-10 h-10 rounded-2xl bg-trust-100 items-center justify-center">
            <Ionicons name="shield-checkmark" size={20} color="#059669" />
          </View>
          <View className="flex-1">
            <Text className="text-ink-900 font-bold">Peace of Mind Protection</Text>
            <Text className="text-ink-500 text-xs mt-0.5">
              Covers small scratches and minor damage. Non-refundable.
            </Text>
            <Text className="text-trust-700 font-bold mt-1 text-sm">
              +{inr(breakdown.damageWaiverFee || (item.daily_price * 0.03))}
            </Text>
          </View>
          <Ionicons
            name={waiver ? "checkmark-circle" : "ellipse-outline"}
            size={24}
            color={waiver ? "#10B981" : "#CDD4E3"}
          />
        </View>
      </Pressable>

      <Card padding="md" className="mb-4">
        <Text className="text-ink-900 font-bold mb-2">Price breakdown</Text>
        <Row label="Rental" value={inr(breakdown.rentalPrice)} />
        <Row label="Service fee (renter)" value={inr(breakdown.serviceFee)} />
        <Row label="Hyperlocal delivery (round-trip)" value={inr(breakdown.deliveryFee)} />
        {breakdown.damageWaiverFee > 0 && (
          <Row label="Damage waiver" value={inr(breakdown.damageWaiverFee)} />
        )}
        <Row label="Refundable deposit" value={inr(breakdown.deposit)} subtle />
        <View className="h-px bg-ink-100 my-2" />
        <Row label="Total to pay" value={inr(breakdown.total)} strong />
      </Card>

      <Card tone="tinted" padding="md" className="mb-5">
        <Text className="text-brand-700 text-xs font-semibold">How it works</Text>
        <Text className="text-ink-700 text-sm mt-1 leading-5">
          1. Owner accepts.{"\n"}2. A nearby commuter is matched.{"\n"}3. OTP-secured pickup &
          delivery.{"\n"}4. Enjoy. Return when done.
        </Text>
      </Card>

      <Button onPress={onConfirm} loading={saving} size="lg">
        Confirm & pay {inr(breakdown.total)}
      </Button>
    </Screen>
  );
}

function Row({
  label,
  value,
  strong,
  subtle,
}: {
  label: string;
  value: string;
  strong?: boolean;
  subtle?: boolean;
}) {
  return (
    <View className="flex-row justify-between py-1">
      <Text className={`text-sm ${subtle ? "text-ink-400" : "text-ink-700"}`}>{label}</Text>
      <Text
        className={`text-sm ${strong ? "text-ink-900 font-bold text-base" : "text-ink-900 font-semibold"}`}
      >
        {value}
      </Text>
    </View>
  );
}
