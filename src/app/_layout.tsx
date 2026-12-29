import { useMemo } from "react";
import { Tabs } from "expo-router";
import { Shuffle, Users, History, Settings } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import { Provider } from "../state";
import { useTheme } from "../ui";
const tabs = [
  { name: "(shuffle)", title: "Shuffle", Icon: Shuffle },
  { name: "groups", title: "Groups", Icon: Users },
  { name: "history", title: "History", Icon: History },
  { name: "settings", title: "Settings", Icon: Settings },
] as const;
export default function Layout() {
  return (
    <Provider>
      <Nav />
    </Provider>
  );
}
function Nav() {
  const c = useTheme();
  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      tabBarActiveTintColor: c.brand,
      tabBarInactiveTintColor: c.muted,
      tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
      tabBarHideOnKeyboard: true,
    }),
    [c],
  );
  return (
    <>
      <StatusBar style={c.dark ? "light" : "dark"} />
      <Tabs screenOptions={screenOptions}>
        {tabs.map(({ name, title, Icon }) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              popToTopOnBlur: name === "(shuffle)",
              tabBarIcon: ({ color }) => <Icon color={color} size={22} />,
            }}
          />
        ))}
        <Tabs.Screen name="about" options={{ href: null }} />
      </Tabs>
    </>
  );
}
