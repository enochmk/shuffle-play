import { Linking } from "react-native";
import {
  Download,
  Eraser,
  Info,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react-native";
import { appName } from "./brand";
import { Page, T, Row, Card, Btn, useTheme } from "./ui";
import { initial, notice, confirmAction } from "./state";
import { backup, restore } from "./files";
import { schema } from "./backup";
import { Back, SettingRow, SettingsGroup, usePrefs } from "./settingsShared";

export function PrivacySettings() {
  const c = useTheme();
  return (
    <Page title="Privacy" left={<Back />}>
      <Card>
        <Row>
          <ShieldCheck size={20} color={c.brand} />
          <T bold size={19} flex>
            On this device only
          </T>
        </Row>
        <T>
          Names and results stay on this device unless you export or share
          them. {appName} has no account, ads or analytics. Device backups may
          include local data. Reset removes the app’s records. Delete shared
          files separately.
        </T>
        <T>
          Backups include names and history in plain text. Keep them private,
          and only share them with people you trust.
        </T>
        <Btn
          icon={Info}
          label="Contact and support"
          onPress={() =>
            Linking.openURL("https://github.com/enochmk/shuffle-play/issues")
          }
        />
      </Card>
    </Page>
  );
}

export function DataSettings() {
  const c = useTheme();
  const { data, patch } = usePrefs();
  async function load() {
    try {
      let s = await restore();
      if (!s) return;
      let parsed = schema.parse(JSON.parse(s)),
        migrate = parsed.version < 2,
        next = {
          ...parsed,
          version: 2 as const,
          config: {
            ...parsed.config,
            mode: "Both" as const,
            ...(migrate ? { bench: true } : {}),
          },
          prefs: {
            ...parsed.prefs,
            defaults: {
              ...parsed.prefs.defaults,
              mode: "Both" as const,
              ...(migrate ? { bench: true } : {}),
            },
          },
        };
      confirmAction("Replace all local data with this backup?", () =>
        patch(next), "Restore", true,
      );
    } catch {
      notice(`Unable to read this ${appName} backup. Your data is unchanged.`);
    }
  }
  return (
    <Page title="Data" left={<Back />}>
      <Card>
        <T color={c.muted}>
          Backups include names and history in plain text. Keep them private.
        </T>
      </Card>
      <SettingsGroup title="Backups">
        <SettingRow
          first
          icon={Download}
          label="Back up"
          onPress={() =>
            backup(JSON.stringify(data)).catch(() =>
              notice("Could not share backup"),
            )
          }
        />
        <SettingRow icon={Upload} label="Restore" onPress={load} />
      </SettingsGroup>
      <SettingsGroup title="Delete data">
        <SettingRow
          first
          danger
          icon={Eraser}
          label="Clear history"
          value={data.history.length ? String(data.history.length) : undefined}
          onPress={() =>
            confirmAction("Delete all saved draws?", () =>
              patch({ history: [], current: null }), "Delete all", true,
            )
          }
        />
        <SettingRow
          danger
          icon={Trash2}
          label={"Reset " + appName}
          onPress={() =>
            confirmAction(
              "Erase rosters, groups, results and settings?",
              () => patch(initial),
              "Reset app", true,
            )
          }
        />
      </SettingsGroup>
    </Page>
  );
}
