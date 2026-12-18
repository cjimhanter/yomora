import { createApiClient } from "@yomora/api-client";
import { Platform } from "react-native";

const apiUrl =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android"
    ? "http://10.0.2.2:8000"
    : "http://127.0.0.1:8000");

export const api = createApiClient(apiUrl);
