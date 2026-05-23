// Centralised palette + shared shadow recipes.
// NativeWind classes still drive most styling — these are for inline cases.

export const colors = {
  bg: "#F5F7FB",
  surface: "#FFFFFF",
  ink: "#0B1220",
  inkSoft: "#4A5470",
  inkMuted: "#9AA4BD",
  brand: "#2755F4",
  brandDark: "#1B3FCC",
  trust: "#10B981",
  warn: "#F59E0B",
  danger: "#EF4444",
  border: "#E8ECF5",
};

export const shadow = {
  card: {
    shadowColor: "#0B1220",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 18,
    elevation: 4,
  },
  pill: {
    shadowColor: "#0B1220",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
};
