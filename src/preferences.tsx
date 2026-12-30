import { useRouter } from "expo-router";
import { appVersion } from "./brand";
import {
  Database,
  FileImage,
  Info,
  ShieldCheck,
  Shuffle,
  SunMoon,
  Users,
} from "lucide-react-native";
import { Page } from "./ui";
import { SettingRow, SettingsGroup, defaultsSummary, usePrefs } from "./settingsShared";

// Settings index. Sub-screens live in appearanceSettings.tsx,
// drawSettings.tsx, teamSettings.tsx and dataSettings.tsx; they are
// re-exported here so existing imports keep working.
export { AppearanceSettings } from "./appearanceSettings";
export { DrawSettings } from "./drawSettings";
export { TeamDefaultsSettings, TeamSheetsSettings } from "./teamSettings";
export { PrivacySettings, DataSettings } from "./dataSettings";

export function Preferences() {
  const router = useRouter();
  const { data, p } = usePrefs();
  return (
    <Page title="Settings">
      <SettingsGroup title="Preferences">
        <SettingRow
          first
          icon={SunMoon}
          label="Appearance"
          value={p.theme + " · " + p.accent}
          onPress={() => router.push("/settings/appearance")}
        />
        <SettingRow
          icon={Shuffle}
          label="Draw preferences"
          value={p.quick ? "Quick Mode" : "Standard"}
          onPress={() => router.push("/settings/draw")}
        />
        <SettingRow
          icon={Users}
          label="Team defaults"
          value={defaultsSummary(p)}
          onPress={() => router.push("/settings/team-defaults")}
        />
        <SettingRow
          icon={FileImage}
          label="Team sheets"
          value={p.template}
          onPress={() => router.push("/settings/team-sheets")}
        />
      </SettingsGroup>
      <SettingsGroup title="App & data">
        <SettingRow
          first
          icon={ShieldCheck}
          label="Privacy"
          value="Device storage and sharing"
          onPress={() => router.push("/settings/privacy")}
        />
        <SettingRow
          icon={Database}
          label="Data"
          value={data.history.length === 1 ? "1 saved draw" : data.history.length + " saved draws"}
          onPress={() => router.push("/settings/data")}
        />
        <SettingRow
          icon={Info}
          label="About"
          value={"v" + appVersion}
          onPress={() => router.push("/about")}
        />
      </SettingsGroup>
    </Page>
  );
}
