import { useRouter } from "expo-router";
import { Pressable, View } from "react-native";
import { ArrowLeft, ChevronRight, type LucideIcon } from "lucide-react-native";
import { T, Row, Card, Btn, useTheme, Toggle } from "./ui";
import { useApp } from "./state";

export type Prefs = ReturnType<typeof useApp>["data"]["prefs"];

export function Back() {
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

export function SettingsGroup({ title, children }: {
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

export function SettingRow({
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

export function ToggleRow({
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

export function usePrefs() {
  const { data, patch } = useApp();
  const p = data.prefs;
  const update = (v: Partial<Prefs>) => patch({ prefs: { ...p, ...v } });
  return { data, patch, p, update };
}

export function defaultsSummary(p: Prefs) {
  const d = p.defaults;
  return d.count + " × " + d.size;
}
