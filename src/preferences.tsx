import { useRouter } from "expo-router";
import { appName, appVersion } from "./brand";
import { Switch, Linking, Platform, Pressable, View } from "react-native";
import {
  ArrowLeft,
  ChevronRight,
  Database,
  Download,
  Eraser,
  FileImage,
  Info,
  Palette,
  RotateCcw,
  Save,
  ShieldCheck,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  SunMoon,
  Trash2,
  Upload,
  Users,
  Volume2,
  Vibrate,
  Zap,
  type LucideIcon,
} from "lucide-react-native";
import { Page, T, Row, Card, Choices, Btn, useTheme } from "./ui";
import { useApp, initial, notice, confirmAction } from "./state";
import { backup, restore } from "./files";
import { schema } from "./backup";
import { Setup } from "./modes";
import { templates } from "./export";
import { fontLabel, fontScales, sizes } from "./shareCore";

type Prefs = ReturnType<typeof useApp>["data"]["prefs"];

function Back() {
  const router = useRouter();
  return (
    <Btn
      label="Back"
      icon={ArrowLeft}
      quiet
      onPress={() => (router.canGoBack() ? router.back() : router.navigate("/settings"))}
    />
  );
}

/** Label on the left, current value / control on the right. */
function SettingRow({
  label,
  icon: Icon,
  value,
  onPress,
  right,
  danger,
  first = false,
}: {
  label: string;
  icon?: LucideIcon;
  value?: string;
  onPress?: () => void;
  right?: React.ReactNode;
  danger?: boolean;
  first?: boolean;
}) {
  const c = useTheme();
  const body = (
    <Row>
      {Icon && <Icon size={20} color={danger ? "#b33228" : c.brand} />}
      <T flex color={danger ? "#b33228" : undefined}>
        {label}
      </T>
      {value ? <T color={c.muted}>{value}</T> : null}
      {right ??
        (onPress ? <ChevronRight size={18} color={c.muted} /> : null)}
    </Row>
  );
  const style = {
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderTopWidth: first ? 0 : 1,
    borderColor: c.line,
  } as const;
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({ ...style, opacity: pressed ? 0.6 : 1 })}
    >
      {body}
    </Pressable>
  ) : (
    <View style={style}>{body}</View>
  );
}

function ToggleRow({
  label,
  icon,
  checked,
  onChange,
  first,
}: {
  label: string;
  icon?: LucideIcon;
  checked: boolean;
  onChange: (v: boolean) => void;
  first?: boolean;
}) {
  return (
    <SettingRow
      label={label}
      icon={icon}
      first={first}
      right={
        <Switch
          accessibilityLabel={label}
          value={checked}
          onValueChange={onChange}
        />
      }
    />
  );
}

/** Label left, options right (wrapping to the right edge on narrow screens). */
function ChoiceRow({
  label,
  icon: Icon,
  items,
  value,
  set,
  first,
}: {
  label: string;
  icon: LucideIcon;
  items: string[];
  value: string;
  set: (s: string) => void;
  first?: boolean;
}) {
  const c = useTheme();
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderTopWidth: first ? 0 : 1,
        borderColor: c.line,
      }}
    >
      <Row>
        <Icon size={20} color={c.brand} />
        <T>{label}</T>
      </Row>
      <View style={{ flex: 1, alignItems: "flex-end" }}>
        <Choices items={items} value={value} set={set} />
      </View>
    </View>
  );
}

function usePrefs() {
  const { data, patch } = useApp();
  const p = data.prefs;
  const update = (v: Partial<Prefs>) => patch({ prefs: { ...p, ...v } });
  return { data, patch, p, update };
}

function defaultsSummary(p: Prefs) {
  const d = p.defaults;
  return d.mode === "Size"
    ? d.size + " per team"
    : d.mode === "Both"
      ? d.count + " × " + d.size
      : d.count + " teams";
}

export function Preferences() {
  const router = useRouter();
  const c = useTheme();
  const { data, p } = usePrefs();
  return (
    <Page title="Settings">
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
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
      </Card>
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        <SettingRow
          first
          icon={ShieldCheck}
          label="Privacy"
          onPress={() => router.push("/settings/privacy")}
        />
        <SettingRow
          icon={Database}
          label="Data"
          value={data.history.length + " saved draws"}
          onPress={() => router.push("/settings/data")}
        />
      </Card>
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        <SettingRow
          first
          icon={Info}
          label="About"
          value={"v" + appVersion}
          onPress={() => router.push("/about")}
        />
      </Card>
      <T color={c.muted}>
        {appName} {appVersion} · Built with Expo, React Native and Lucide.
      </T>
    </Page>
  );
}

export function AppearanceSettings() {
  const { p, update } = usePrefs();
  return (
    <Page title="Appearance" left={<Back />}>
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        <ChoiceRow
          first
          icon={SunMoon}
          label="Theme"
          items={["System", "Light", "Dark"]}
          value={p.theme}
          set={(theme) => update({ theme })}
        />
        <ChoiceRow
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

export function DrawSettings() {
  const { p, update } = usePrefs();
  const items: {
    k: "shake" | "motion" | "sound" | "haptics" | "auto" | "quick";
    label: string;
    icon: LucideIcon;
    hide?: boolean;
  }[] = [
    { k: "shake", label: "Shake to reshuffle", icon: Vibrate, hide: Platform.OS === "web" },
    { k: "motion", label: "Animated reveal", icon: Sparkles },
    { k: "sound", label: "Sound effects", icon: Volume2 },
    { k: "haptics", label: "Haptics", icon: Zap },
    { k: "auto", label: "Save draws automatically", icon: Save },
    { k: "quick", label: "Quick Mode", icon: Shuffle },
  ];
  const visible = items.filter((i) => !i.hide);
  return (
    <Page title="Draw preferences" left={<Back />}>
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        {visible.map((item, i) => (
          <ToggleRow
            key={item.k}
            first={i === 0}
            icon={item.icon}
            label={item.label}
            checked={p[item.k]}
            onChange={(v) => update({ [item.k]: v })}
          />
        ))}
      </Card>
    </Page>
  );
}

export function TeamDefaultsSettings() {
  const { patch, p, update } = usePrefs();
  const c = useTheme();
  return (
    <Page title="Team defaults" left={<Back />}>
      <Card>
        <Row>
          <SlidersHorizontal size={20} color={c.brand} />
          <T flex color={c.muted}>
            Used for new rosters and loaded groups.
          </T>
        </Row>
        <Setup config={p.defaults} set={(defaults) => update({ defaults })} />
        <Btn
          icon={Users}
          label="Apply to current roster"
          onPress={() => patch({ config: p.defaults })}
        />
      </Card>
    </Page>
  );
}

export function TeamSheetsSettings() {
  const { p, update } = usePrefs();
  return (
    <Page title="Team sheets" left={<Back />}>
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        <ChoiceRow
          first
          icon={FileImage}
          label="Template"
          items={templates}
          value={p.template}
          set={(template) => update({ template })}
        />
        <ChoiceRow
          icon={RotateCcw}
          label="Size"
          items={sizes.map((s) => s.id)}
          value={p.exportSize}
          set={(exportSize) => update({ exportSize })}
        />
        <ChoiceRow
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
        <ToggleRow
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
      </Card>
    </Page>
  );
}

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
      let next = schema.parse(JSON.parse(s));
      confirmAction("Replace all local data with this backup?", () =>
        patch(next),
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
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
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
      </Card>
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        <SettingRow
          first
          danger
          icon={Eraser}
          label="Clear history"
          value={data.history.length ? String(data.history.length) : undefined}
          onPress={() =>
            confirmAction("Delete all saved draws?", () =>
              patch({ history: [], current: null }),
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
            )
          }
        />
      </Card>
    </Page>
  );
}
