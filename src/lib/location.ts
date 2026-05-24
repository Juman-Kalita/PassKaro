import * as Location from "expo-location";
import { Platform } from "react-native";

export interface Coords {
  lat: number;
  lng: number;
  accuracy?: number | null;
  heading?: number | null;
  speed?: number | null;
}

export async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === "web") {
    // Browser permission is requested at getCurrentPosition time.
    return true;
  }
  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === "granted";
}

export async function getCurrentLocation(): Promise<Coords | null> {
  try {
    if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.geolocation) {
      return await new Promise<Coords | null>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          (pos) =>
            resolve({
              lat: pos.coords.latitude,
              lng: pos.coords.longitude,
              accuracy: pos.coords.accuracy ?? null,
              heading: pos.coords.heading ?? null,
              speed: pos.coords.speed ?? null,
            }),
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
        );
      });
    }
    const granted = await requestLocationPermission();
    if (!granted) return null;
    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return {
      lat: pos.coords.latitude,
      lng: pos.coords.longitude,
      accuracy: pos.coords.accuracy ?? null,
      heading: pos.coords.heading ?? null,
      speed: pos.coords.speed ?? null,
    };
  } catch {
    return null;
  }
}

// Watch position changes. Returns an unsubscribe function.
export async function watchLocation(
  onUpdate: (c: Coords) => void,
  onError?: (err: unknown) => void
): Promise<() => void> {
  if (Platform.OS === "web" && typeof navigator !== "undefined" && navigator.geolocation) {
    const id = navigator.geolocation.watchPosition(
      (pos) =>
        onUpdate({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy ?? null,
          heading: pos.coords.heading ?? null,
          speed: pos.coords.speed ?? null,
        }),
      (err) => onError?.(err),
      { enableHighAccuracy: true, distanceFilter: 10, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }
  const granted = await requestLocationPermission();
  if (!granted) {
    onError?.(new Error("Location permission denied"));
    return () => {};
  }
  const sub = await Location.watchPositionAsync(
    {
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 5000,
      distanceInterval: 10,
    },
    (loc) =>
      onUpdate({
        lat: loc.coords.latitude,
        lng: loc.coords.longitude,
        accuracy: loc.coords.accuracy ?? null,
        heading: loc.coords.heading ?? null,
        speed: loc.coords.speed ?? null,
      })
  );
  return () => sub.remove();
}
