import Constants from "expo-constants";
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
      <Card
        style={{
          backgroundColor: "#073c31",
          alignItems: "center",
          padding: 20,
          borderWidth: 0,
        }}
      >
        <Image
          source={require("../../assets/enoch.jpg")}
          accessibilityLabel="Enoch Klufio"
          style={{
            width: 124,
            height: 124,
            borderRadius: 62,
            borderWidth: 3,
            borderColor: "#bdfa68",
          }}
        />
        <T bold size={26} color="white">
          Enoch Klufio
        </T>
        <T color="#bdfa68" bold>
          Creator of ShufflePlay · Accra, Ghana
        </T>
        <T color="white">
          I&apos;m a software developer and sports enthusiast who enjoys building
          practical apps that solve everyday problems.
        </T>
        <T color="white">
          I created ShufflePlay to make organizing friendly games easier,
          fairer, and more enjoyable. The idea is simple — spend less time
          debating teams and more time playing.
        </T>
        <T color="white">
          Through ShufflePlay, I hope to bring people together through sport,
          one great game at a time.
        </T>
      </Card>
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
      <T color={c.muted}>ShufflePlay {Constants.expoConfig?.version}</T>
    </Page>
  );
}
