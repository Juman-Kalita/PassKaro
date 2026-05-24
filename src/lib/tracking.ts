import { supabase } from "./supabase";
import type { Coords } from "./location";

/**
 * Upsert the commuter's latest position. One row per commuter — always
 * overwritten. Realtime subscribers downstream see the postgres change.
 */
export async function publishCommuterLocation(
  commuterId: string,
  coords: Coords,
  activeBookingId: string | null,
  isSharing = true
) {
  return supabase.from("commuter_locations").upsert(
    {
      commuter_id: commuterId,
      lat: coords.lat,
      lng: coords.lng,
      heading: coords.heading ?? null,
      speed: coords.speed ?? null,
      active_booking_id: activeBookingId,
      is_sharing: isSharing,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "commuter_id" }
  );
}

export async function stopSharing(commuterId: string) {
  return supabase
    .from("commuter_locations")
    .update({ is_sharing: false, active_booking_id: null })
    .eq("commuter_id", commuterId);
}

export async function fetchCommuterLocation(commuterId: string) {
  const { data } = await supabase
    .from("commuter_locations")
    .select("*")
    .eq("commuter_id", commuterId)
    .maybeSingle();
  return data;
}

/**
 * Subscribe to live updates on a commuter's location row.
 * Returns an unsubscribe function.
 */
export function subscribeCommuterLocation(
  commuterId: string,
  onUpdate: (row: {
    lat: number;
    lng: number;
    heading: number | null;
    speed: number | null;
    is_sharing: boolean;
    updated_at: string;
  }) => void
) {
  const channel = supabase
    .channel(`commuter-loc:${commuterId}`)
    .on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: "commuter_locations",
        filter: `commuter_id=eq.${commuterId}`,
      },
      (payload) => {
        const row = (payload.new ?? payload.old) as any;
        if (!row) return;
        onUpdate({
          lat: Number(row.lat),
          lng: Number(row.lng),
          heading: row.heading,
          speed: row.speed,
          is_sharing: row.is_sharing,
          updated_at: row.updated_at,
        });
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
