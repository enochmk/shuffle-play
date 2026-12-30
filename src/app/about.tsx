import { appName, appVersion } from "../brand";
import { Image, View, Linking, Pressable } from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowUpRight,
  ArrowLeft,
  MessageCircle,
  Ghost,
  AtSign,
  Code2,
} from "lucide-react-native";
import { Page, Card, T, Btn, useTheme } from "../ui";
import { notice } from "../state";
const links = [
  ["WhatsApp", "+233500025938", "https://wa.me/233500025938", MessageCircle],
  ["X", "@enochmk", "https://x.com/enochmk", AtSign],
  ["Snapchat", "enochmk", "https://www.snapchat.com/add/enochmk", Ghost],
  ["GitHub", "enochmk", "https://github.com/enochmk", Code2],
] as const;
export default function About() {
  const c = useTheme(),
    router = useRouter();
  return (
    <Page
      title="About the creator"
      left={
        <Btn
          label="Back"
          quiet
          only
          icon={ArrowLeft}
          onPress={() => router.navigate("/settings")}
        />
      }
    >
      <View style={{ gap: 16, paddingVertical: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 16 }}>
          <Image
            source={require("../../assets/enoch.jpg")}
            accessibilityLabel="Enoch Klufio"
            style={{ width: 88, height: 88, borderRadius: 44 }}
          />
          <View style={{ flex: 1, gap: 4 }}>
            <T bold size={24}>Enoch Klufio</T>
            <T color={c.brand} bold>Creator of ShufflePlay</T>
            <T color={c.muted} size={14}>Accra, Ghana</T>
          </View>
        </View>
        <T>
          I’m a software developer and a sports fan. I built ShufflePlay for
          friendly games because I’d rather spend the time playing than
          debating who’s on which team.
        </T>
        <T>
          My hope is that a fair draw makes it easier to get everyone together
          for a game.
        </T>
      </View>
      <T bold size={20}>
        Get in touch
      </T>
      <Card style={{ gap: 0 }}>
        {links.map(([name, value, url, Icon], i) => (
          <Pressable
            key={name}
            accessibilityRole="link"
            accessibilityLabel={name + " " + value}
            onPress={() =>
              Linking.openURL(url).catch(() => notice("Could not open " + url))
            }
            style={({ pressed }) => ({
              flexDirection: "row",
              alignItems: "center",
              gap: 12,
              paddingVertical: 14,
              borderTopWidth: i ? 1 : 0,
              borderColor: c.line,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Icon color={c.brand} />
            <View style={{ flex: 1 }}>
              <T bold>{name}</T>
              <T color={c.muted}>{value}</T>
            </View>
            <ArrowUpRight size={18} color={c.brand} />
          </Pressable>
        ))}
      </Card>
      <T color={c.muted}>{appName} {appVersion}</T>
    </Page>
  );
}
