import { Tabs } from "expo-router/js-tabs";

import { Icon } from "../../ui/Icon";
import { usePalette } from "../../ui/theme";

const tabs = [
  ["index", "Home", "home"],
  ["library", "Library", "library"],
  ["games", "Games", "games"],
  ["profile", "Profile", "profile"],
] as const;

export default function TabLayout() {
  const colors = usePalette();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        tabBarLabelStyle: { fontWeight: "600", fontSize: 12 },
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ color, size }) => (
              <Icon name={icon} color={color} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
