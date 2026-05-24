import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { Avatar } from "~/components/Avatar";
import { Badge } from "~/components/Badge";
import { Button } from "~/components/Button";
import { Card } from "~/components/Card";
import { Header } from "~/components/Header";
import { Input } from "~/components/Input";
import { LocationShareToggle } from "~/components/LocationShareToggle";
import { MiniMap } from "~/components/MiniMap";
import { OTPDisplay } from "~/components/OTPBox";
import { Screen } from "~/components/Screen";
import { StatusPill } from "~/components/StatusPill";
import {
  completeBooking,
  setBookingStatus,
  verifyOtp,
} from "~/lib/booking";
import { inr, statusLabel, timeAgo } from "~/lib/format";
import { supabase } from "~/lib/supabase";
import {
  fetchCommuterLocation,
  subscribeCommuterLocation,
} from "~/lib/tracking";
import { useAuth } from "~/store/auth";
import type { BookingRow, ItemRow, OtpType, UserRow } from "~/types/db";

type BookingFull = BookingRow & {
  item?: Pick<ItemRow, "title" | "images" | "address" | "owner_id" | "location_lat" | "location_lng">;
};

interface CommuterLive {
  lat: number;
  lng: number;
  is_sharing: boolean;
  updated_at: string;
}

const ACTIVE_DELIVERY_STATUSES = new Set([
  "commuter_assigned",
  "pickup_pending",
  "picked_up",
  "delivery_pending",
  "delivered",
  "rental_active",
  "return_pickup_pending",
  "returning",
]);

export default function BookingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { userId, profile } = useAuth();
  const [booking, setBooking] = useState<BookingFull | null>(null);
  const [owner, setOwner] = useState<UserRow | null>(null);
  const [renter, setRenter] = useState<UserRow | null>(null);
  const [commuter, setCommuter] = useState<UserRow | null>(null);
  const [otpInput, setOtpInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [commuterLive, setCommuterLive] = useState<CommuterLive | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const { data } = await supabase
      .from("bookings")
      .select("*, item:items(title, images, address, owner_id, location_lat, location_lng)")
      .eq("id", id)
      .maybeSingle();
    if (!data) return;
    setBooking(data as BookingFull);
    const ids = [data.owner_id, data.renter_id, data.commuter_id].filter(Boolean) as string[];
    if (ids.length) {
      const { data: us } = await supabase.from("users").select("*").in("id", ids);
      const map = new Map(((us ?? []) as UserRow[]).map((u) => [u.id, u]));
      setOwner(map.get(data.owner_id) ?? null);
      setRenter(map.get(data.renter_id) ?? null);
      if (data.commuter_id) setCommuter(map.get(data.commuter_id) ?? null);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  // Subscribe to live commuter location for any booking that's in flight.
  useEffect(() => {
    if (!booking?.commuter_id) {
      setCommuterLive(null);
      return;
    }
    if (!ACTIVE_DELIVERY_STATUSES.has(booking.status)) {
      setCommuterLive(null);
      return;
    }
    let mounted = true;
    fetchCommuterLocation(booking.commuter_id).then((row) => {
      if (mounted && row) {
        setCommuterLive({
          lat: Number(row.lat),
          lng: Number(row.lng),
          is_sharing: row.is_sharing,
          updated_at: row.updated_at,
        });
      }
    });
    const unsub = subscribeCommuterLocation(booking.commuter_id, (row) => {
      if (mounted) setCommuterLive(row);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, [booking?.commuter_id, booking?.status]);

  if (!booking) {
    return (
      <View className="flex-1 items-center justify-center bg-ink-50">
        <ActivityIndicator color="#2755F4" />
      </View>
    );
  }

  const isOwner = userId === booking.owner_id;
  const isRenter = userId === booking.renter_id;
  const isCommuter = userId === booking.commuter_id;

  // --- actions ---
  async function ownerAccept() {
    setBusy(true);
    await setBookingStatus(booking!.id, "owner_accepted");
    setTimeout(async () => {
      // simulate auto-search
      await setBookingStatus(booking!.id, "searching_commuter");
      await load();
      setBusy(false);
    }, 400);
  }

  async function ownerReject() {
    setBusy(true);
    await setBookingStatus(booking!.id, "cancelled");
    await load();
    setBusy(false);
  }

  async function commuterAccept() {
    if (!userId) return;
    setBusy(true);
    await supabase
      .from("bookings")
      .update({ commuter_id: userId, status: "commuter_assigned" })
      .eq("id", booking!.id);
    await supabase.from("deliveries").insert({
      booking_id: booking!.id,
      commuter_id: userId,
      status: "assigned",
      fee: booking!.commuter_fee,
    });
    await load();
    setBusy(false);
  }

  async function tryOtp(type: OtpType) {
    if (!userId) return;
    setBusy(true);
    const res = await verifyOtp(booking!, type, userId, otpInput);
    if (!res.ok) {
      setBusy(false);
      Alert.alert("Couldn't verify", res.message);
      return;
    }
    setOtpInput("");
    // advance status based on type
    if (type === "pickup") {
      await supabase.from("bookings").update({ status: "picked_up" }).eq("id", booking!.id);
      await supabase.from("items").update({ status: "in_transit" }).eq("id", booking!.item_id);
    } else if (type === "delivery") {
      await supabase
        .from("bookings")
        .update({ status: "rental_active" })
        .eq("id", booking!.id);
      await supabase.from("items").update({ status: "rented" }).eq("id", booking!.item_id);
    } else if (type === "return_pickup") {
      await supabase
        .from("bookings")
        .update({ status: "returning" })
        .eq("id", booking!.id);
      await supabase.from("items").update({ status: "returning" }).eq("id", booking!.item_id);
    } else if (type === "return_delivery") {
      await completeBooking(booking!);
    }
    await load();
    setBusy(false);
  }

  async function requestReturn() {
    setBusy(true);
    await setBookingStatus(booking!.id, "return_requested");
    // request → returns trigger issues return OTPs server-side; we also flip to pickup_pending
    setTimeout(async () => {
      await setBookingStatus(booking!.id, "return_pickup_pending");
      await load();
      setBusy(false);
    }, 400);
  }

  // Decide which OTP this user should enter at this status.
  function otpAffordance(): { label: string; type: OtpType } | null {
    if (isCommuter) {
      if (booking!.status === "commuter_assigned" || booking!.status === "pickup_pending")
        return { label: "Enter pickup OTP (from owner)", type: "pickup" };
      if (booking!.status === "picked_up" || booking!.status === "delivery_pending")
        return { label: "Enter delivery OTP (from renter)", type: "delivery" };
      if (booking!.status === "return_pickup_pending")
        return { label: "Enter return pickup OTP (from renter)", type: "return_pickup" };
      if (booking!.status === "returning")
        return { label: "Enter return delivery OTP (from owner)", type: "return_delivery" };
    }
    return null;
  }
  const otpAff = otpAffordance();

  // Which OTP is this user supposed to SHARE?
  function otpToShare(): { label: string; value?: string | null } | null {
    if (isOwner) {
      if (["commuter_assigned", "pickup_pending"].includes(booking!.status))
        return { label: "Share pickup OTP with commuter", value: booking!.pickup_otp };
      if (booking!.status === "returning" || booking!.status === "return_pickup_pending")
        return { label: "Share return delivery OTP with commuter", value: booking!.return_delivery_otp };
    }
    if (isRenter) {
      if (["picked_up", "delivery_pending"].includes(booking!.status))
        return { label: "Share delivery OTP with commuter", value: booking!.delivery_otp };
      if (booking!.status === "return_pickup_pending")
        return { label: "Share return pickup OTP with commuter", value: booking!.return_pickup_otp };
    }
    return null;
  }
  const sharePill = otpToShare();

  const Party = ({
    role,
    user,
  }: {
    role: string;
    user: UserRow | null;
  }) => (
    <View className="flex-row items-center gap-3">
      <Avatar uri={user?.profile_image} name={user?.full_name} size={36} />
      <View>
        <Text className="text-ink-400 text-xs">{role}</Text>
        <Text className="text-ink-900 font-semibold">{user?.full_name ?? "—"}</Text>
      </View>
    </View>
  );

  return (
    <Screen>
      <Header title="Booking" subtitle={`#${booking.id.slice(0, 8).toUpperCase()}`} />

      <Card padding="lg" className="mb-4">
        <View className="flex-row items-start justify-between mb-2">
          <View className="flex-1 pr-2">
            <Text className="text-ink-900 font-bold text-lg" numberOfLines={1}>
              {booking.item?.title ?? "Item"}
            </Text>
            <Text className="text-ink-400 text-xs">
              {new Date(booking.start_time).toLocaleString()} →{" "}
              {new Date(booking.end_time).toLocaleString()}
            </Text>
          </View>
          <StatusPill status={booking.status} />
        </View>
        <View className="flex-row items-center justify-between mt-2">
          <Text className="text-ink-400 text-xs">Total paid</Text>
          <Text className="text-ink-900 font-bold">{inr(booking.total_amount)}</Text>
        </View>
        <View className="flex-row items-center justify-between mt-1">
          <Text className="text-ink-400 text-xs">Payment</Text>
          <Badge tone={booking.payment_status === "paid" ? "trust" : "warn"}>
            {statusLabel(booking.payment_status)}
          </Badge>
        </View>
      </Card>

      <Card padding="md" className="mb-4">
        <View className="gap-3">
          <Party role="Owner" user={owner} />
          <View className="h-px bg-ink-100" />
          <Party role="Renter" user={renter} />
          {commuter ? (
            <>
              <View className="h-px bg-ink-100" />
              <Party role="Commuter" user={commuter} />
            </>
          ) : null}
        </View>
      </Card>

      {/* Commuter-side: share live location while on an active delivery */}
      {isCommuter && ACTIVE_DELIVERY_STATUSES.has(booking.status) ? (
        <LocationShareToggle activeBookingId={booking.id} />
      ) : null}

      {/* Live tracking — pickup pin, drop pin, commuter pin (realtime).
         Hidden once the booking is past the delivery window. */}
      {ACTIVE_DELIVERY_STATUSES.has(booking.status) ? (
        <Card padding="md" className="mb-4">
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-7 h-7 rounded-xl bg-brand-50 items-center justify-center">
                <Ionicons name="map" size={14} color="#2755F4" />
              </View>
              <Text className="text-ink-900 font-bold">Live tracking</Text>
            </View>
            {commuterLive ? (
              <Badge tone={commuterLive.is_sharing ? "trust" : "neutral"}>
                {commuterLive.is_sharing ? "Live" : "Paused"} · {timeAgo(commuterLive.updated_at)}
              </Badge>
            ) : (
              <Badge tone="neutral">Awaiting commuter</Badge>
            )}
          </View>
          <MiniMap
            pickup={
              booking.item?.location_lat != null && booking.item?.location_lng != null
                ? {
                    lat: booking.item.location_lat,
                    lng: booking.item.location_lng,
                    label: "Pickup",
                  }
                : null
            }
            drop={
              // Drop = renter's last known location if we have it via commuterLive
              // (placeholder: re-use renter coords later when collected).
              commuterLive && booking.item?.location_lat != null
                ? null
                : null
            }
            commuter={
              commuterLive ? { lat: commuterLive.lat, lng: commuterLive.lng } : null
            }
            height={220}
          />
        </Card>
      ) : null}

      {/* OTP to share */}
      {sharePill?.value ? (
        <Card padding="lg" className="mb-4">
          <OTPDisplay code={sharePill.value} label={sharePill.label} />
          <Text className="text-ink-400 text-xs mt-3">
            Only share with the assigned commuter at the time of handover. Codes expire after 24
            hours.
          </Text>
        </Card>
      ) : null}

      {/* OTP to enter */}
      {otpAff ? (
        <Card padding="md" className="mb-4">
          <Text className="text-ink-900 font-bold mb-2">{otpAff.label}</Text>
          <Input
            placeholder="6-digit OTP"
            keyboardType="number-pad"
            maxLength={6}
            value={otpInput}
            onChangeText={setOtpInput}
          />
          <Button onPress={() => tryOtp(otpAff.type)} loading={busy} disabled={otpInput.length < 6}>
            Verify
          </Button>
        </Card>
      ) : null}

      {/* Role-specific action buttons */}
      {isOwner && booking.status === "pending_owner_approval" ? (
        <View className="gap-2 mb-4">
          <Button onPress={ownerAccept} loading={busy}>
            Accept booking
          </Button>
          <Button variant="secondary" onPress={ownerReject}>
            Reject
          </Button>
        </View>
      ) : null}

      {isRenter && booking.status === "rental_active" ? (
        <Button onPress={requestReturn} variant="dark" loading={busy} className="mb-3">
          Request return pickup
        </Button>
      ) : null}

      {/* Available delivery job for commuters */}
      {!isOwner &&
      !isRenter &&
      booking.status === "searching_commuter" &&
      profile &&
      (profile.commuter_tier !== "tier1" || booking.total_amount < 5000) ? (
        <Button onPress={commuterAccept} variant="trust" loading={busy} className="mb-3">
          Accept this delivery
        </Button>
      ) : null}

      {/* Issues */}
      {!["completed", "cancelled"].includes(booking.status) ? (
        <Pressable
          onPress={() => router.push({ pathname: "/dispute/new", params: { bookingId: booking.id } } as any)}
          className="bg-white border border-ink-100 rounded-2xl p-3 flex-row items-center justify-between mb-4"
        >
          <View className="flex-row items-center gap-3">
            <View className="w-9 h-9 rounded-2xl bg-red-50 items-center justify-center">
              <Ionicons name="alert-circle-outline" size={18} color="#DC2626" />
            </View>
            <Text className="text-ink-900 font-semibold">Report a problem</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#9AA4BD" />
        </Pressable>
      ) : null}

      {booking.status === "completed" ? (
        <Card padding="md" tone="tinted" className="mb-4">
          <View className="flex-row items-center gap-2 mb-1">
            <Ionicons name="checkmark-done-circle" size={18} color="#059669" />
            <Text className="text-trust-700 font-bold">All done!</Text>
          </View>
          <Text className="text-ink-500 text-sm">
            Earnings credited and deposit released. Tap below to rate everyone.
          </Text>
        </Card>
      ) : null}
    </Screen>
  );
}
