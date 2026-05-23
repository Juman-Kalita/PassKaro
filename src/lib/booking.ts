import { supabase } from "./supabase";
import type { BookingRow, BookingStatus, OtpType } from "~/types/db";

// Single source of truth for status transitions across the entire lifecycle.
export const STATUS_FLOW: BookingStatus[] = [
  "pending_owner_approval",
  "owner_accepted",
  "searching_commuter",
  "commuter_assigned",
  "pickup_pending",
  "picked_up",
  "delivery_pending",
  "delivered",
  "rental_active",
  "return_requested",
  "return_pickup_pending",
  "returning",
  "returned",
  "completed",
];

export function nextStatus(s: BookingStatus): BookingStatus | null {
  const i = STATUS_FLOW.indexOf(s);
  if (i < 0 || i === STATUS_FLOW.length - 1) return null;
  return STATUS_FLOW[i + 1];
}

export async function setBookingStatus(id: string, status: BookingStatus) {
  return supabase.from("bookings").update({ status }).eq("id", id);
}

export async function logOtp(
  bookingId: string,
  type: OtpType,
  enteredBy: string,
  value: string,
  ok: boolean
) {
  await supabase.from("otp_logs").insert({
    booking_id: bookingId,
    otp_type: type,
    entered_by: enteredBy,
    entered_value: value,
    status: ok ? "verified" : "failed",
    verified_at: ok ? new Date().toISOString() : null,
  });
}

export interface OtpVerifyResult {
  ok: boolean;
  message: string;
}

export async function verifyOtp(
  booking: BookingRow,
  type: OtpType,
  enteredBy: string,
  value: string
): Promise<OtpVerifyResult> {
  const stored =
    type === "pickup"
      ? booking.pickup_otp
      : type === "delivery"
      ? booking.delivery_otp
      : type === "return_pickup"
      ? booking.return_pickup_otp
      : booking.return_delivery_otp;

  const expiresAt =
    type === "pickup"
      ? booking.pickup_otp_expires_at
      : type === "delivery"
      ? booking.delivery_otp_expires_at
      : type === "return_pickup"
      ? booking.return_pickup_otp_expires_at
      : booking.return_delivery_otp_expires_at;

  if (!stored) return { ok: false, message: "OTP not issued yet." };
  if (expiresAt && new Date(expiresAt) < new Date()) {
    await logOtp(booking.id, type, enteredBy, value, false);
    return { ok: false, message: "OTP expired." };
  }
  const ok = stored === value.trim();
  await logOtp(booking.id, type, enteredBy, value, ok);
  return { ok, message: ok ? "Verified." : "OTP doesn't match." };
}

export async function completeBooking(booking: BookingRow) {
  // Credit owner, commuter, and release deposit to renter via wallet_transactions
  const updates = [
    supabase.from("wallet_transactions").insert({
      user_id: booking.owner_id,
      booking_id: booking.id,
      type: "credit",
      amount: booking.rental_price - booking.platform_fee,
      description: `Owner earnings · ${booking.id.slice(0, 8)}`,
    }),
    booking.commuter_id
      ? supabase.from("wallet_transactions").insert({
          user_id: booking.commuter_id,
          booking_id: booking.id,
          type: "credit",
          amount: booking.commuter_fee,
          description: `Delivery payout · ${booking.id.slice(0, 8)}`,
        })
      : Promise.resolve({ error: null } as any),
    supabase.from("wallet_transactions").insert({
      user_id: booking.renter_id,
      booking_id: booking.id,
      type: "release",
      amount: booking.deposit_amount,
      description: `Deposit released · ${booking.id.slice(0, 8)}`,
    }),
    supabase
      .from("bookings")
      .update({ status: "completed", payment_status: "paid" })
      .eq("id", booking.id),
    supabase.from("items").update({ status: "available" }).eq("id", booking.item_id),
  ];
  await Promise.all(updates);
}
