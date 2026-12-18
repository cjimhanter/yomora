import { Link } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { Icon } from "../../ui/Icon";
import { Landscape } from "../../ui/Landscape";
import { Screen } from "../../ui/Screen";
import { type, usePalette } from "../../ui/theme";

export default function Home() {
  const colors = usePalette();
  return (
    <Screen>
      <Landscape />
      <View style={{ gap: 10 }}>
        <Text style={[type.label, { color: colors.accent }]}>CHAPTER 01</Text>
        <Text style={[type.title, { color: colors.ink }]}>
          Manga brings us together.
        </Text>
        <Text style={[type.body, { color: colors.muted }]}>
          Welcome to Yomora. Soon you can save your favorite stories, meet other
          readers and play games together.
        </Text>
      </View>
      {__DEV__ && (
        <Link href="/connection" asChild>
          <Pressable
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.link,
              {
                borderColor: colors.border,
                backgroundColor: colors.surface,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <Icon name="pulse" color={colors.accent} />
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={[type.label, { color: colors.muted }]}>
                DEVELOPMENT
              </Text>
              <Text style={[type.heading, { color: colors.ink }]}>
                Check connection
              </Text>
            </View>
            <Icon name="next" color={colors.muted} size={20} />
          </Pressable>
        </Link>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  link: {
    flexDirection: "row",
    gap: 16,
    alignItems: "center",
    borderRadius: 16,
    padding: 18,
    borderWidth: 1,
  },
});
