import { useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  LinearGradient,
  Line,
  Path,
  Polygon,
  RadialGradient,
  Rect,
  Stop,
} from "react-native-svg";

// Animated side-view delivery scooter:
//  • wheels spin
//  • body + box bob gently (suspension feel)
//  • motion lines slide and fade-loop on the left
// All shapes are SVG primitives — no native 3D deps, works on web + native.
export function HeroCube({ size = 300 }: { size?: number }) {
  const bob = useRef(new Animated.Value(0)).current;
  const spin = useRef(new Animated.Value(0)).current;
  const dash = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(bob, {
          toValue: 1,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(bob, {
          toValue: 0,
          duration: 900,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ])
    ).start();
    Animated.loop(
      Animated.timing(spin, {
        toValue: 1,
        duration: 900,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
    Animated.loop(
      Animated.timing(dash, {
        toValue: 1,
        duration: 700,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();
  }, []);

  const bobY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });
  const wheelRotate = spin.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });
  const linesX = dash.interpolate({ inputRange: [0, 1], outputRange: [0, -28] });
  const linesOpacity = dash.interpolate({
    inputRange: [0, 0.1, 0.85, 1],
    outputRange: [0, 1, 1, 0],
  });

  const s = size / 320;
  const wheelPx = 60 * s;
  const backLeft = (100 - 30) * s;
  const frontLeft = (240 - 30) * s;
  const wheelTop = (248 - 30) * s;

  return (
    <View style={{ width: size, height: size }}>
      {/* === Static backdrop: stage glow + ground shadow === */}
      <Svg
        width={size}
        height={size}
        viewBox="0 0 320 320"
        style={{ position: "absolute" }}
      >
        <Defs>
          <RadialGradient id="stage" cx="50%" cy="55%" r="55%">
            <Stop offset="0%" stopColor="#DCE3F2" stopOpacity="0.9" />
            <Stop offset="60%" stopColor="#E8ECF5" stopOpacity="0.4" />
            <Stop offset="100%" stopColor="#E8ECF5" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle cx="160" cy="180" r="150" fill="url(#stage)" />
        <Ellipse cx="160" cy="270" rx="105" ry="7" fill="#0B1220" fillOpacity="0.08" />
      </Svg>

      {/* === Sliding motion lines === */}
      <Animated.View
        style={{
          position: "absolute",
          width: size,
          height: size,
          transform: [{ translateX: linesX }],
          opacity: linesOpacity,
        }}
        pointerEvents="none"
      >
        <Svg width={size} height={size} viewBox="0 0 320 320">
          <Path d="M25 205 L55 205" stroke="#CDD4E3" strokeWidth="3" strokeLinecap="round" />
          <Path d="M15 225 L50 225" stroke="#CDD4E3" strokeWidth="3" strokeLinecap="round" />
          <Path d="M30 245 L62 245" stroke="#CDD4E3" strokeWidth="3" strokeLinecap="round" />
        </Svg>
      </Animated.View>

      {/* === Bobbing scooter (body + box + wheels) === */}
      <Animated.View
        style={{
          position: "absolute",
          width: size,
          height: size,
          transform: [{ translateY: bobY }],
        }}
        pointerEvents="none"
      >
        <Svg width={size} height={size} viewBox="0 0 320 320">
          <Defs>
            <LinearGradient id="bodyGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FF8FA0" />
              <Stop offset="100%" stopColor="#E64C61" />
            </LinearGradient>
            <LinearGradient id="shieldGrad" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FF7A8C" />
              <Stop offset="100%" stopColor="#C93E54" />
            </LinearGradient>
            <LinearGradient id="boxTop" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#FFF6E5" />
              <Stop offset="100%" stopColor="#EBD9B0" />
            </LinearGradient>
            <LinearGradient id="boxLeft" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#E1B97A" />
              <Stop offset="100%" stopColor="#A8814A" />
            </LinearGradient>
            <LinearGradient id="boxRight" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor="#C99A5B" />
              <Stop offset="100%" stopColor="#8D6533" />
            </LinearGradient>
          </Defs>

          {/* Footboard */}
          <Path d="M105,225 L235,225 L235,238 L105,238 Z" fill="#101729" />
          {/* Rear body */}
          <Path
            d="M 75,225 Q 65,178 95,168 L 165,162 Q 185,162 192,180 L 205,225 Z"
            fill="url(#bodyGrad)"
          />
          <Path
            d="M 92,172 L 165,166 L 165,172 L 92,178 Z"
            fill="#FFFFFF"
            fillOpacity="0.25"
          />
          {/* Front shield */}
          <Path
            d="M 215,225 L 215,148 Q 215,138 225,138 L 245,138 Q 254,138 254,148 L 254,225 Z"
            fill="url(#shieldGrad)"
          />
          {/* Steering column */}
          <Rect x="232" y="225" width="14" height="23" fill="#1B2238" />
          {/* Handlebar */}
          <Path d="M 224,140 L 232,88 L 244,88 L 252,140 Z" fill="#1B2238" />
          <Rect x="220" y="80" width="40" height="10" rx="5" fill="#1B2238" />
          {/* Headlight */}
          <Circle cx="237" cy="122" r="7" fill="#FFD55C" />
          <Circle cx="237" cy="122" r="3" fill="#FFFFFF" />

          {/* Cargo package */}
          <G transform="translate(70 90)">
            <Polygon points="0,30 32,14 64,30 32,46" fill="url(#boxTop)" />
            <Polygon points="0,30 32,46 32,86 0,70" fill="url(#boxLeft)" />
            <Polygon points="64,30 32,46 32,86 64,70" fill="url(#boxRight)" />
            <Line
              x1="32"
              y1="14"
              x2="32"
              y2="46"
              stroke="#7A5826"
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
            <Path
              d="M 0,30 L 64,30"
              stroke="#7A5826"
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
            <Path
              d="M 32,46 L 32,86"
              stroke="#7A5826"
              strokeOpacity="0.5"
              strokeWidth="1.5"
            />
          </G>
        </Svg>

        {/* === Spinning wheels (inside bobbing wrapper) === */}
        <Animated.View
          style={{
            position: "absolute",
            left: backLeft,
            top: wheelTop,
            width: wheelPx,
            height: wheelPx,
            transform: [{ rotate: wheelRotate }],
          }}
        >
          <Wheel size={wheelPx} />
        </Animated.View>
        <Animated.View
          style={{
            position: "absolute",
            left: frontLeft,
            top: wheelTop,
            width: wheelPx,
            height: wheelPx,
            transform: [{ rotate: wheelRotate }],
          }}
        >
          <Wheel size={wheelPx} />
        </Animated.View>
      </Animated.View>
    </View>
  );
}

function Wheel({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="-30 -30 60 60">
      <Circle cx="0" cy="0" r="30" fill="#1B2238" />
      <Circle cx="0" cy="0" r="15" fill="#F5F7FB" />
      {/* spokes — visible during rotation */}
      <Line x1="-15" y1="0" x2="15" y2="0" stroke="#1B2238" strokeWidth="2" />
      <Line x1="0" y1="-15" x2="0" y2="15" stroke="#1B2238" strokeWidth="2" />
      <Line
        x1="-10.6"
        y1="-10.6"
        x2="10.6"
        y2="10.6"
        stroke="#1B2238"
        strokeWidth="1.5"
        opacity="0.4"
      />
      <Line
        x1="-10.6"
        y1="10.6"
        x2="10.6"
        y2="-10.6"
        stroke="#1B2238"
        strokeWidth="1.5"
        opacity="0.4"
      />
      <Circle cx="0" cy="0" r="4" fill="#1B2238" />
    </Svg>
  );
}
