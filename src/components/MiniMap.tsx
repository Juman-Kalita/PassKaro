import { Ionicons } from "@expo/vector-icons";
import { useMemo } from "react";
import { Text, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  G,
  LinearGradient,
  Line,
  Path,
  Polygon,
  Rect,
  Stop,
} from "react-native-svg";
import { distanceKm } from "~/lib/format";

export interface MapPoint {
  lat: number;
  lng: number;
  label?: string;
}

interface Props {
  pickup?: MapPoint | null;
  drop?: MapPoint | null;
  commuter?: MapPoint | null;
  height?: number;
}

// Stylized SVG map. Auto-fits all markers in view, draws a curved route
// between pickup → drop, and pulses the commuter pin when present.
// Works on web + iOS + Android without a Google Maps key.
//
// TO SWAP IN GOOGLE MAPS:
//  1. npx expo install react-native-maps
//  2. Wrap this file with a Platform.OS guard and render <MapView /> from
//     react-native-maps natively, falling back to this SVG view on web.
export function MiniMap({ pickup, drop, commuter, height = 240 }: Props) {
  const pts = [pickup, drop, commuter].filter(Boolean) as MapPoint[];

  const { project, bounds } = useMemo(() => {
    if (pts.length === 0) {
      return { project: () => ({ x: 0, y: 0 }), bounds: null as null | any };
    }
    const lats = pts.map((p) => p.lat);
    const lngs = pts.map((p) => p.lng);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);

    // pad bounds a bit so markers aren't flush against edges
    const padLat = Math.max((maxLat - minLat) * 0.4, 0.001);
    const padLng = Math.max((maxLng - minLng) * 0.4, 0.001);

    const bbox = {
      minLat: minLat - padLat,
      maxLat: maxLat + padLat,
      minLng: minLng - padLng,
      maxLng: maxLng + padLng,
    };

    const W = 320;
    const H = 220;
    const project = (p: MapPoint) => {
      const x = ((p.lng - bbox.minLng) / (bbox.maxLng - bbox.minLng)) * W;
      const y = H - ((p.lat - bbox.minLat) / (bbox.maxLat - bbox.minLat)) * H;
      return { x, y };
    };
    return { project, bounds: bbox };
  }, [pickup?.lat, pickup?.lng, drop?.lat, drop?.lng, commuter?.lat, commuter?.lng]);

  const pickupPt = pickup ? project(pickup) : null;
  const dropPt = drop ? project(drop) : null;
  const commuterPt = commuter ? project(commuter) : null;

  // Curved route between pickup and drop
  let routePath = "";
  if (pickupPt && dropPt) {
    const cx = (pickupPt.x + dropPt.x) / 2;
    const cy = (pickupPt.y + dropPt.y) / 2 - 30; // arc up
    routePath = `M ${pickupPt.x} ${pickupPt.y} Q ${cx} ${cy} ${dropPt.x} ${dropPt.y}`;
  }

  const totalKm =
    pickup && drop ? distanceKm({ lat: pickup.lat, lng: pickup.lng }, { lat: drop.lat, lng: drop.lng }) : null;

  if (pts.length === 0) {
    return (
      <View
        style={{ height, borderRadius: 24, overflow: "hidden", backgroundColor: "#EEF1F8" }}
        className="items-center justify-center"
      >
        <Ionicons name="map-outline" size={28} color="#9AA4BD" />
        <Text className="text-ink-400 text-sm mt-2">No location set yet</Text>
      </View>
    );
  }

  return (
    <View
      style={{
        height,
        borderRadius: 24,
        overflow: "hidden",
        backgroundColor: "#EEF3FA",
      }}
    >
      <Svg width="100%" height={height} viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
        <Defs>
          <LinearGradient id="mapBg" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor="#F1F5FB" />
            <Stop offset="100%" stopColor="#E1E8F5" />
          </LinearGradient>
        </Defs>

        {/* base */}
        <Rect width="320" height="220" fill="url(#mapBg)" />

        {/* faint grid */}
        <G stroke="#D4DCEC" strokeWidth="0.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <Line key={`v${i}`} x1={(i * 320) / 8} y1="0" x2={(i * 320) / 8} y2="220" />
          ))}
          {Array.from({ length: 6 }).map((_, i) => (
            <Line key={`h${i}`} x1="0" y1={(i * 220) / 6} x2="320" y2={(i * 220) / 6} />
          ))}
        </G>

        {/* abstract "road" shapes for visual texture */}
        <Path
          d="M -20 60 Q 100 80 200 50 T 360 100"
          stroke="#D4DCEC"
          strokeWidth="14"
          strokeLinecap="round"
          fill="none"
        />
        <Path
          d="M -20 170 Q 80 150 180 175 T 360 160"
          stroke="#D4DCEC"
          strokeWidth="10"
          strokeLinecap="round"
          fill="none"
        />

        {/* route */}
        {routePath ? (
          <>
            <Path
              d={routePath}
              stroke="#0B1220"
              strokeWidth="3.5"
              fill="none"
              strokeLinecap="round"
              strokeDasharray="6,5"
            />
          </>
        ) : null}

        {/* pickup marker */}
        {pickupPt ? <Marker x={pickupPt.x} y={pickupPt.y} color="#10B981" icon="A" /> : null}

        {/* drop marker */}
        {dropPt ? <Marker x={dropPt.x} y={dropPt.y} color="#EF4444" icon="B" /> : null}

        {/* commuter live position */}
        {commuterPt ? (
          <G>
            <Circle cx={commuterPt.x} cy={commuterPt.y} r="14" fill="#2755F4" fillOpacity="0.18" />
            <Circle cx={commuterPt.x} cy={commuterPt.y} r="8" fill="#2755F4" fillOpacity="0.35" />
            <Circle cx={commuterPt.x} cy={commuterPt.y} r="5" fill="#2755F4" />
            <Circle cx={commuterPt.x} cy={commuterPt.y} r="2" fill="#FFFFFF" />
          </G>
        ) : null}
      </Svg>

      {/* overlay legend */}
      <View
        style={{
          position: "absolute",
          left: 12,
          top: 12,
          backgroundColor: "rgba(255,255,255,0.85)",
          paddingHorizontal: 10,
          paddingVertical: 6,
          borderRadius: 999,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        }}
      >
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#10B981" }} />
        <Text style={{ fontSize: 11, color: "#0B1220", fontWeight: "600" }}>Pickup</Text>
        <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#EF4444", marginLeft: 6 }} />
        <Text style={{ fontSize: 11, color: "#0B1220", fontWeight: "600" }}>Drop</Text>
        {commuter ? (
          <>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: "#2755F4", marginLeft: 6 }} />
            <Text style={{ fontSize: 11, color: "#0B1220", fontWeight: "600" }}>Live</Text>
          </>
        ) : null}
      </View>

      {totalKm != null ? (
        <View
          style={{
            position: "absolute",
            right: 12,
            bottom: 12,
            backgroundColor: "rgba(11,18,32,0.85)",
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 999,
          }}
        >
          <Text style={{ fontSize: 11, color: "#fff", fontWeight: "700" }}>
            {totalKm.toFixed(1)} km
          </Text>
        </View>
      ) : null}
    </View>
  );
}

function Marker({ x, y, color, icon }: { x: number; y: number; color: string; icon: string }) {
  return (
    <G>
      {/* pin */}
      <Path
        d={`M ${x} ${y} c -10 -14 -10 -22 0 -22 c 10 0 10 8 0 22 Z`}
        fill={color}
        transform={`translate(0, -2)`}
      />
      <Circle cx={x} cy={y - 16} r="9" fill={color} />
      <Circle cx={x} cy={y - 16} r="5.5" fill="#fff" />
      <Polygon points={`${x},${y} ${x - 1.5},${y - 4} ${x + 1.5},${y - 4}`} fill={color} />
    </G>
  );
}
