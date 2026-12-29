import { Tabs } from "expo-router";
import { Shuffle, Users, History, Settings } from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import { Provider } from "../state";
import { useTheme } from "../ui";
export default function Layout() {
  return (
    <Provider>
      <Nav />
    </Provider>
  );
}
function Nav() {
  const c = useTheme();
  return (
    <>
      <StatusBar style={c.dark ? "light" : "dark"} />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: c.brand,
          tabBarInactiveTintColor: c.muted,
          tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line },
          tabBarHideOnKeyboard: true,
        }}
      >
        {(["index", "groups", "history", "settings"] as const).map(
          (name, i) => {
            let Icon = [Shuffle, Users, History, Settings][i];
            return (
              <Tabs.Screen
                key={name}
                name={name}
                options={{
                  title: ["Shuffle", "Groups", "History", "Settings"][i],
                  tabBarIcon: ({ color }) => <Icon color={color} size={22} />,
                }}
              />
            );
          },
        )}
      </Tabs>
    </>
  );
}
