import { Stack } from "expo-router";
import { useReducedMotion } from "react-native-reanimated";
import { useTheme } from "../../ui";

export default function SettingsLayout() {
  const c = useTheme();
  const reduced = useReducedMotion();
  return (
    <Stack screenOptions={{
      headerShown: false,
      animation: reduced ? "none" : "default",
      contentStyle: { backgroundColor: c.bg },
    }} />
  );
}
