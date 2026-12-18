import { useQuery } from "@tanstack/react-query";
import { ApiError, type Health, type Readiness } from "@yomora/api-client";
import { Redirect, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { api } from "../api";
import { Icon } from "../ui/Icon";
import { Screen } from "../ui/Screen";
import { type, usePalette } from "../ui/theme";

export default function Connection() {
  return __DEV__ ? <ConnectionChecks /> : <Redirect href="/" />;
}

function useCheck(endpoint: "health" | "ready") {
  return useQuery<Health | Readiness>({
    queryKey: ["connection", api.origin, endpoint],
    queryFn: ({ signal }) => api[endpoint](signal),
    retry: false,
    networkMode: "always",
  });
}

function ConnectionChecks() {
  const router = useRouter();
  const colors = usePalette();
  const health = useCheck("health");
  const ready = useCheck("ready");
  const checking = health.isFetching || ready.isFetching;
  return (
    <Screen tab={false}>
      <Pressable
        style={styles.back}
        accessibilityRole="button"
        onPress={() =>
          router.canGoBack() ? router.back() : router.replace("/")
        }
      >
        <Icon name="back" color={colors.ink} />
        <Text style={[type.heading, { color: colors.ink }]}>Home</Text>
      </Pressable>
      <View style={{ gap: 8 }}>
        <Text style={[type.label, { color: colors.accent }]}>DEVELOPMENT</Text>
        <Text style={[type.title, { color: colors.ink }]}>Connection</Text>
        <Text selectable style={[type.body, { color: colors.muted }]}>
          {api.origin ?? "Invalid API address"}
        </Text>
      </View>
      <View style={{ gap: 12 }}>
        <CheckRow title="API server" query={health} />
        <CheckRow title="PostgreSQL" query={ready} />
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={checking}
        accessibilityState={{ busy: checking, disabled: checking }}
        onPress={() => {
          void health.refetch();
          void ready.refetch();
        }}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: colors.ink,
            opacity: checking || pressed ? 0.65 : 1,
          },
        ]}
      >
        <Text style={[type.heading, { color: colors.background }]}>
          {checking ? "Checking..." : "Check again"}
        </Text>
      </Pressable>
    </Screen>
  );
}

function CheckRow({
  title,
  query,
}: {
  title: string;
  query: ReturnType<typeof useCheck>;
}) {
  const colors = usePalette();
  const waiting = query.isFetching || query.isPending;
  const message =
    query.error instanceof ApiError ? query.error.message : "Check failed.";
  const status = waiting
    ? "Checking..."
    : query.isError
      ? message
      : "Connected";
  return (
    <View
      style={[
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={[type.heading, { color: colors.ink }]}>{title}</Text>
        <Text
          accessibilityLiveRegion="polite"
          style={[type.body, { color: colors.muted }]}
        >
          {status}
        </Text>
      </View>
      {waiting ? (
        <ActivityIndicator color={colors.muted} />
      ) : (
        <Icon
          name={query.isError ? "warning" : "check"}
          color={query.isError ? colors.accent : colors.success}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    minHeight: 48,
    alignSelf: "flex-start",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 18,
    borderRadius: 16,
    borderWidth: 1,
  },
  button: { padding: 18, borderRadius: 16, alignItems: "center" },
});
