import { useRouter } from "expo-router";
import { appName, appVersion } from "./brand";
import { Linking, Platform, Pressable, View } from "react-native";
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
import { Page, T, Row, Card, OptionField, Btn, useTheme, Toggle } from "./ui";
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
      only
      icon={ArrowLeft}
      quiet
      onPress={() => (router.canGoBack() ? router.back() : router.navigate("/settings"))}
    />
  );
}

function SettingsGroup({ title, children }: {
  title?: string;
  children: React.ReactNode;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: 8 }}>
      {title && <T size={13} bold color={c.muted}>{title}</T>}
      <Card style={{ gap: 0, padding: 0, overflow: "hidden" }}>
        {children}
      </Card>
    </View>
  );
}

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
  const color = danger ? (c.dark ? "#ffa79a" : "#b33228") : c.brand;
  const body = (
    <Row>
      {Icon && (
        <View style={{
          width: 38,
          height: 38,
          borderRadius: 12,
          backgroundColor: danger ? color + "16" : c.soft,
          alignItems: "center",
          justifyContent: "center",
          marginRight: 4,
        }}>
          <Icon size={20} color={color} />
        </View>
      )}
      <View style={{ flex: 1, gap: 3 }}>
        <T bold color={danger ? color : c.ink}>{label}</T>
        {value && <T size={13} color={c.muted}>{value}</T>}
      </View>
      {right ??
        (onPress ? <ChevronRight size={18} color={c.muted} /> : null)}
    </Row>
  );
  const style = {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: first ? 0 : 1,
    borderColor: c.line,
  } as const;
  return onPress ? (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityValue={value ? { text: value } : undefined}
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
        <Toggle
          accessibilityLabel={label}
          value={checked}
          onValueChange={onChange}
        />
      }
    />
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
  return d.count + " × " + d.size;
}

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
      <SettingsGroup>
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
      </SettingsGroup>
    </Page>
  );
}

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
