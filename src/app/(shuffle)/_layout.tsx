import { useReducedMotion } from "react-native-reanimated";
import { Stack } from "expo-router";
import { useTheme } from "../../ui";

export const unstable_settings = { initialRouteName: "index" };

export default function ShuffleLayout() {
  const c = useTheme();
  const reduced = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reduced ? "none" : "default",
        // Themed scene background so transition frames never show white.
        contentStyle: { backgroundColor: c.bg },
      }}
    >
      {/* These steps replace one another. Keep the active draw visible during swaps. */}
      <Stack.Screen name="starters" options={{ animation: "none" }} />
      <Stack.Screen name="substitutes" options={{ animation: "none", gestureEnabled: false }} />
      <Stack.Screen name="results" options={{ animation: "none" }} />
    </Stack>
  );
}
