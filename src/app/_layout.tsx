import "../focus.css";
import { useMemo } from "react";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { Tabs } from "expo-router";
import { House, Users, History, Settings } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import { Provider } from "../state";
import { useTheme } from "../ui";
const tabs = [
  { name: "(shuffle)", title: "Home", Icon: House },
  { name: "groups", title: "Groups", Icon: Users },
  { name: "history", title: "History", Icon: History },
  { name: "settings", title: "Settings", Icon: Settings },
] as const;
export default function Layout() {
  return (
    <KeyboardProvider>
      <Provider>
        <Nav />
      </Provider>
    </KeyboardProvider>
  );
}
function Nav() {
  const c = useTheme();
  const screenOptions = useMemo(
    () => ({
      headerShown: false,
      sceneStyle: { backgroundColor: c.bg },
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
