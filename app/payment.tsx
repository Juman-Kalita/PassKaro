import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import { Badge } from "~/components/Badge";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Screen } from "~/components/Screen";
import { inr } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import { useAuth } from "~/store/auth";

const METHODS = [
  { key: "upi", label: "UPI", icon: "qr-code-outline" as const, body: "PhonePe, GPay, Paytm" },
  { key: "card", label: "Card", icon: "card-outline" as const, body: "Credit / Debit" },
  { key: "netbanking", label: "Net banking", icon: "business-outline" as const, body: "All major banks" },
  { key: "wallet", label: "PassKaro wallet", icon: "wallet-outline" as const, body: "Use credit balance" },
];

export default function Payment() {
  const { bookingId, amount } = useLocalSearchParams<{ bookingId: string; amount: string }>();
  const router = useRouter();
  const { userId } = useAuth();
  const [method, setMethod] = useState("upi");
  const [loading, setLoading] = useState(false);

  async function onPay() {
    if (!bookingId || !userId) return;
    setLoading(true);
    const amt = Number(amount);
    const txn = "TXN-" + Date.now().toString(36).toUpperCase();

    // Create the payment record
    const { error: payErr } = await supabase.from("payments").insert({
      booking_id: bookingId,
      user_id: userId,
      amount: amt,
      payment_type: "rent",
      status: "paid",
      provider: "simulated",
      transaction_id: txn,
    });

    // Update booking payment status (status flow happens after owner accepts)
    const { error: bookErr } = await supabase
      .from("bookings")
      .update({ payment_status: "paid" })
      .eq("id", bookingId);

    // Wallet record
    await supabase.from("wallet_transactions").insert({
      user_id: userId,
      booking_id: bookingId,
      type: "debit",
      amount: amt,
      description: `Booking payment · ${txn}`,
    });

    setLoading(false);
    if (payErr || bookErr) {
      Alert.alert("Payment failed", payErr?.message ?? bookErr?.message ?? "Try again");
      return;
    }
    router.replace(`/booking/${bookingId}` as any);
  }

  return (
    <Screen>
      <Header title="Secure checkout" subtitle={`Booking · ${bookingId?.slice(0, 8)}`} />

      <Card padding="lg" tone="dark" className="mb-4">
        <Badge tone="brand">SIMULATED</Badge>
        <Text className="text-white mt-3 text-sm opacity-80">Amount payable</Text>
        <Text className="text-white text-4xl font-bold mt-1">{inr(Number(amount))}</Text>
        <Text className="text-ink-300 text-xs mt-2">
          This is a simulated payment for MVP. Razorpay/Cashfree can be wired in later — see README.
        </Text>
      </Card>

      <Text className="text-ink-700 font-bold mb-2">Pick payment method</Text>
      <View className="gap-2 mb-5">
        {METHODS.map((m) => {
          const on = method === m.key;
          return (
            <Pressable
              key={m.key}
              onPress={() => setMethod(m.key)}
              className={`p-4 rounded-2xl border-2 flex-row items-center ${
                on ? "border-brand-500 bg-brand-50" : "border-ink-100 bg-white"
              }`}
            >
              <View
                className={`w-11 h-11 rounded-2xl items-center justify-center mr-3 ${
                  on ? "bg-brand-500" : "bg-ink-100"
                }`}
              >
                <Ionicons name={m.icon} size={20} color={on ? "#fff" : "#4A5470"} />
              </View>
              <View className="flex-1">
                <Text className="text-ink-900 font-bold">{m.label}</Text>
                <Text className="text-ink-400 text-xs">{m.body}</Text>
              </View>
              <Ionicons
                name={on ? "checkmark-circle" : "ellipse-outline"}
                size={22}
                color={on ? "#2755F4" : "#CDD4E3"}
              />
            </Pressable>
          );
        })}
      </View>

      <Card padding="md" tone="tinted" className="mb-5">
        <View className="flex-row items-center gap-2">
          <Ionicons name="lock-closed" size={14} color="#1B3FCC" />
          <Text className="text-brand-700 text-xs font-semibold">
            Deposit held in escrow until safe return.
          </Text>
        </View>
      </Card>

      <Button onPress={onPay} loading={loading} size="lg">
        Pay {inr(Number(amount))} now
      </Button>
    </Screen>
  );
}
