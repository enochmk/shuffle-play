import { FileImage, Info, RotateCcw, ShieldCheck, Sparkles, Users } from "lucide-react-native";
import { appName } from "./brand";
import { Page, T, Card, OptionField, Btn, useTheme } from "./ui";
import { Setup } from "./modes";
import { templates } from "./export";
import { fontLabel, fontScales, sizes } from "./shareCore";
import { Back, SettingsGroup, ToggleRow, usePrefs } from "./settingsShared";

export function TeamDefaultsSettings() {
  const { patch, p, update } = usePrefs();
  const c = useTheme();
  return (
    <Page title="Team defaults" left={<Back />}>
      <T color={c.muted}>Applies to new rosters and groups you load.</T>
      <Card>
        <Setup config={p.defaults} set={(defaults) => update({ defaults })} />
      </Card>
      <Btn
        primary
        icon={Users}
        label="Apply to current roster"
        onPress={() => patch({ config: p.defaults })}
      />
    </Page>
  );
}

export function TeamSheetsSettings() {
  const { p, update } = usePrefs();
  return (
    <Page title="Team sheets" left={<Back />}>
      <Card style={{ gap: 20 }}>
        <OptionField
          icon={FileImage}
          label="Template"
          items={templates}
          value={p.template}
          set={(template) => update({ template })}
        />
        <OptionField
          icon={RotateCcw}
          label="Size"
          items={sizes.map((s) => s.id)}
          value={p.exportSize}
          set={(exportSize) => update({ exportSize })}
        />
        <OptionField
          icon={Sparkles}
          label="Text size"
          items={fontScales.map(fontLabel)}
          value={fontLabel(p.fontScale)}
          set={(label) =>
            update({
              fontScale:
                fontScales.find((s) => fontLabel(s) === label) ?? 1,
            })
          }
        />
      </Card>
      <SettingsGroup>
        <ToggleRow
          first
          icon={Info}
          label="Show date"
          checked={p.date}
          onChange={(v) => update({ date: v })}
        />
        <ToggleRow
          icon={ShieldCheck}
          label={"Show " + appName + " credit"}
          checked={p.branding}
          onChange={(v) => update({ branding: v })}
        />
      </SettingsGroup>
    </Page>
  );
}
