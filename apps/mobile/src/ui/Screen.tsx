import type { ReactNode } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import Svg, { Path } from "react-native-svg";

import { Icon, type IconName } from "./Icon";
import { type, usePalette } from "./theme";

export function Screen({
  children,
  tab = true,
}: {
  children: ReactNode;
  tab?: boolean;
}) {
  const colors = usePalette();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={
        tab ? ["top", "left", "right"] : ["top", "bottom", "left", "right"]
      }
    >
      <ScrollView contentContainerStyle={styles.page}>
        {tab && (
          <View style={styles.brand}>
            <Svg width={34} height={34} viewBox="0 0 32 32">
              <Path
                fill={colors.accent}
                d="M1 3H10L16 12 22 3H31L20 19V30L16 27 12 30V19Z"
              />
            </Svg>
            <Text style={[styles.name, { color: colors.ink }]}>Yomora</Text>
          </View>
        )}
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Placeholder({
  title,
  icon,
  children,
}: {
  title: string;
  icon: IconName;
  children: string;
}) {
  const colors = usePalette();
  return (
    <Screen>
      <View style={styles.placeholder}>
        <View
          style={[
            styles.tile,
            { borderColor: colors.border, backgroundColor: colors.surface },
          ]}
        >
          <Icon name={icon} size={44} color={colors.accent} />
        </View>
        <Text style={[type.label, { color: colors.accent }]}>COMING SOON</Text>
        <Text style={[type.title, { color: colors.ink }]}>{title}</Text>
        <Text style={[type.body, { color: colors.muted, textAlign: "center" }]}>
          {children}
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 32,
    alignSelf: "center",
    width: "100%",
    maxWidth: 600,
    flexGrow: 1,
    gap: 24,
  },
  brand: { flexDirection: "row", alignItems: "center", gap: 7 },
  name: { fontSize: 28, fontWeight: "900", letterSpacing: -1.2 },
  placeholder: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    gap: 12,
    paddingBottom: 48,
  },
  tile: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    marginBottom: 12,
    transform: [{ rotate: "-6deg" }],
  },
});
