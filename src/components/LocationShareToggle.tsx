import { Ionicons } from "@expo/vector-icons";
import { useEffect, useRef, useState } from "react";
import { Alert, Pressable, Switch, Text, View } from "react-native";
import { Card } from "~/components/Card";
import {
  getCurrentLocation,
  watchLocation,
  type Coords,
} from "~/lib/location";
import {
  publishCommuterLocation,
  stopSharing,
} from "~/lib/tracking";
import { useAuth } from "~/store/auth";

/**
 * Rendered on commuter screens during active deliveries.
 * When enabled: watches position continuously and publishes to
 * `commuter_locations`. Owner/renter see it on their MiniMap in realtime.
 */
export function LocationShareToggle({ activeBookingId }: { activeBookingId: string | null }) {
  const { userId } = useAuth();
  const [enabled, setEnabled] = useState(false);
  const [latest, setLatest] = useState<Coords | null>(null);
  const unsubRef = useRef<null | (() => void)>(null);

  useEffect(() => {
    return () => {
      // Always release the watcher when this component unmounts
      unsubRef.current?.();
      unsubRef.current = null;
    };
  }, []);

  async function toggle(next: boolean) {
    if (!userId) return;
    if (next) {
      const first = await getCurrentLocation();
      if (!first) {
        Alert.alert(
          "Couldn't get location",
          "Grant the app location permission to share your position with the renter."
        );
        return;
      }
      setLatest(first);
      await publishCommuterLocation(userId, first, activeBookingId, true);
      const unsub = await watchLocation(
        async (coords) => {
          setLatest(coords);
          await publishCommuterLocation(userId, coords, activeBookingId, true);
        },
        (err) => console.warn("watchLocation error", err)
      );
      unsubRef.current = unsub;
      setEnabled(true);
    } else {
      unsubRef.current?.();
      unsubRef.current = null;
      await stopSharing(userId);
      setEnabled(false);
    }
  }

  return (
    <Card padding="md" className="mb-3">
      <View className="flex-row items-center">
        <View className="w-10 h-10 rounded-2xl bg-brand-50 items-center justify-center mr-3">
          <Ionicons name="navigate" size={18} color="#2755F4" />
        </View>
        <View className="flex-1">
          <Text className="text-ink-900 font-bold">Share live location</Text>
          <Text className="text-ink-400 text-xs">
            {enabled
              ? latest
                ? `Broadcasting · ${latest.lat.toFixed(4)}, ${latest.lng.toFixed(4)}`
                : "Broadcasting…"
              : "Turn on so the renter can see you en route."}
          </Text>
        </View>
        <Switch
          value={enabled}
          onValueChange={toggle}
          trackColor={{ true: "#2755F4", false: "#CDD4E3" }}
          thumbColor="#fff"
        />
      </View>
    </Card>
  );
}
