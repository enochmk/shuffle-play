import { Palette, SunMoon } from "lucide-react-native";
import { Page, Card, OptionField } from "./ui";
import { Back, usePrefs } from "./settingsShared";

export function AppearanceSettings() {
  const { p, update } = usePrefs();
  return (
    <Page title="Appearance" left={<Back />}>
      <Card style={{ gap: 20 }}>
        <OptionField
          icon={SunMoon}
          label="Theme"
          items={["System", "Light", "Dark"]}
          value={p.theme}
          set={(theme) => update({ theme })}
        />
        <OptionField
          icon={Palette}
          label="Accent"
          items={["Green", "Ocean", "Plum"]}
          value={p.accent}
          set={(accent) => update({ accent })}
        />
      </Card>
    </Page>
  );
}
