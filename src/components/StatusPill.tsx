import type { BookingStatus, ItemStatus, KycStatus, DisputeStatus } from "~/types/db";
import { Badge } from "./Badge";
import { statusLabel } from "~/lib/format";

type AnyStatus = BookingStatus | ItemStatus | KycStatus | DisputeStatus | string;

function toneFor(s: AnyStatus): "neutral" | "brand" | "trust" | "warn" | "danger" | "dark" {
  switch (s) {
    case "available":
    case "approved":
    case "completed":
    case "delivered":
    case "rental_active":
    case "resolved":
      return "trust";
    case "pending_owner_approval":
    case "searching_commuter":
    case "pickup_pending":
    case "delivery_pending":
    case "return_pickup_pending":
    case "returning":
    case "return_requested":
    case "pending":
    case "investigating":
      return "warn";
    case "owner_accepted":
    case "commuter_assigned":
    case "picked_up":
    case "in_transit":
    case "booked":
    case "rented":
    case "returned":
      return "brand";
    case "suspended":
    case "cancelled":
    case "disputed":
    case "unavailable":
    case "rejected":
      return "danger";
    case "open":
      return "warn";
    default:
      return "neutral";
  }
}

export function StatusPill({ status }: { status: AnyStatus }) {
  return <Badge tone={toneFor(status)}>{statusLabel(status)}</Badge>;
}
