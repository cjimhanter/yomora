import { StyleSheet, useColorScheme } from "react-native";

const light = {
  background: "#F9F7F2",
  surface: "#FFFFFF",
  ink: "#1C1B20",
  muted: "#615E65",
  border: "#DCD8D3",
  accent: "#BE3424",
  success: "#136751",
};
const dark = {
  background: "#141418",
  surface: "#212126",
  ink: "#FFFAF1",
  muted: "#C0BDC5",
  border: "#403E47",
  accent: "#FF806B",
  success: "#72D5B3",
};

export function usePalette() {
  return useColorScheme() === "dark" ? dark : light;
}

export const type = StyleSheet.create({
  title: {
    fontSize: 36,
    lineHeight: 41,
    fontWeight: "900",
    letterSpacing: -1.2,
  },
  body: { fontSize: 17, lineHeight: 25 },
  label: {
    fontSize: 12,
    lineHeight: 17,
    letterSpacing: 1.7,
    fontWeight: "800",
  },
  heading: { fontSize: 17, fontWeight: "700" },
});
