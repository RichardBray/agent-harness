import type { CapacitorConfig } from "@capacitor/cli";

export default {
  appId: "__APP_ID__",
  appName: "__TITLE__",
  webDir: "dist",
  backgroundColor: "#f6efe2",
  ios: { contentInset: "never", scrollEnabled: false },
} satisfies CapacitorConfig;
