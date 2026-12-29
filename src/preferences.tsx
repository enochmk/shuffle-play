import { useRouter } from "expo-router";
import { appName, appVersion } from "./brand";
import { Switch, Linking, Platform } from "react-native";
import { Page, T, Row, Card, Choices, Btn, useTheme } from "./ui";
import { useApp, initial, notice, confirmAction } from "./state";
import { backup, restore } from "./files";
import { schema } from "./backup";
import { Setup } from "./modes";
import { templates } from "./export";
import { fontLabel, fontScales, sizes } from "./shareCore";
export function Preferences() {
  const router = useRouter();
  const { data, patch } = useApp(),
    p = data.prefs,
    c = useTheme();
  function update(v: Partial<typeof p>) {
    patch({ prefs: { ...p, ...v } });
  }
  function toggle(
    k:
      | "shake"
      | "motion"
      | "sound"
      | "haptics"
      | "auto"
      | "branding"
      | "date"
      | "quick",
    label: string,
  ) {
    return (
      <Row>
        <T flex>{label}</T>
        <Switch
          accessibilityLabel={label}
          value={p[k]}
          onValueChange={(v) => update({ [k]: v })}
        />
      </Row>
    );
  }
  async function load() {
    try {
      let s = await restore();
      if (!s) return;
      let next = schema.parse(JSON.parse(s));
      confirmAction("Replace all local data with this backup?", () =>
        patch(next),
      );
    } catch {
      notice(`Unable to read this ${appName} backup. Your data is unchanged.`);
    }
  }
  return (
    <Page
      title="Settings"
      right={<Btn label="About me" onPress={() => router.push("/about")} />}
    >
      <Card>
        <T bold size={19}>
          Appearance
        </T>
        <Choices
          items={["System", "Light", "Dark"]}
          value={p.theme}
          set={(theme) => update({ theme })}
        />
        <Choices
          items={["Green", "Ocean", "Plum"]}
          value={p.accent}
          set={(accent) => update({ accent })}
        />
      </Card>
      <Card>
        <T bold size={19}>
          Draw preferences
        </T>
        {Platform.OS !== "web" && toggle("shake", "Shake to reshuffle")}
        {toggle("motion", "Animated reveal")}
        {toggle("sound", "Sound effects")}
        {toggle("haptics", "Haptics")}
        {toggle("auto", "Save draws automatically")}
        {toggle("quick", "Quick Mode")}
      </Card>
      <Card>
        <T bold size={19}>
          Team defaults
        </T>
        <T color={c.muted}>Used for new rosters and loaded groups.</T>
        <Setup config={p.defaults} set={(defaults) => update({ defaults })} />
        <Btn
          label="Apply to current roster"
          onPress={() => patch({ config: p.defaults })}
        />
      </Card>
      <Card>
        <T bold size={19}>
          Team sheets
        </T>
        <Choices
          items={templates}
          value={p.template}
          set={(template) => update({ template })}
        />
        <Choices
          items={sizes.map((s) => s.id)}
          value={p.exportSize}
          set={(exportSize) => update({ exportSize })}
        />
        <Choices
          items={fontScales.map(fontLabel)}
          value={fontLabel(p.fontScale)}
          set={(label) =>
            update({ fontScale: fontScales.find((s) => fontLabel(s) === label) ?? 1 })
          }
        />
        {toggle("date", "Show date")}
        {toggle("branding", `Show ${appName} credit`)}
      </Card>
      <Card>
        <T bold size={19}>
          Local data
        </T>
        <T>
          Backups include names and history in plain text. Keep them private.
        </T>
        <Row>
          <Btn
            flex
            label="Back up"
            onPress={() =>
              backup(JSON.stringify(data)).catch(() =>
                notice("Could not share backup"),
              )
            }
          />
          <Btn flex label="Restore" onPress={load} />
        </Row>
        <Btn
          quiet
          danger
          label="Clear history"
          onPress={() =>
            confirmAction("Delete all saved draws?", () =>
              patch({ history: [], current: null }),
            )
          }
        />
        <Btn
          quiet
          danger
          label={`Reset ${appName}`}
          onPress={() =>
            confirmAction("Erase rosters, groups, results and settings?", () =>
              patch(initial),
            )
          }
        />
      </Card>
      <Card>
        <T size={19} bold>
          {appName} {appVersion}
        </T>
        <T>Built with Expo, React Native and Lucide.</T>
        <T bold>Privacy</T>
        <T>
          Names and results stay on this device unless you export or share them.
          {appName} has no account, ads or analytics. Device backups may include
          local data. Reset removes the app’s records. Delete shared files
          separately.
        </T>
        <Btn
          label="Contact and support"
          onPress={() =>
            Linking.openURL("https://github.com/enochmk/shuffle-play/issues")
          }
        />
      </Card>
    </Page>
  );
}
