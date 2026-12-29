import { Stack } from "expo-router";
import { useTheme } from "../../ui";

export default function ShuffleLayout() {
  const c = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        // Themed scene background so transition frames never show white.
        contentStyle: { backgroundColor: c.bg },
      }}
    />
  );
}
