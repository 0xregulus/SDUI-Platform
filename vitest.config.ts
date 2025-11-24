import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    globals: true,
    environment: "jsdom"
  },
  resolve: {
    alias: {
      "@sdui/ui-schema": path.resolve(__dirname, "packages/ui-schema/src"),
      "@sdui/ui-server": path.resolve(__dirname, "packages/ui-server/src"),
      "@sdui/ui-web": path.resolve(__dirname, "packages/ui-web/src"),
      "@sdui/ui-native": path.resolve(__dirname, "packages/ui-native/src"),
      "@sdui/native-ui": path.resolve(__dirname, "packages/native-ui/src")
    }
  }
});
