import React, { useState } from "react";
import {
  Platform,
  Switch,
  useWindowDimensions,
  View,
  Text,
  TextInput,
  Pressable,
  type SwitchProps,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import type { LucideIcon } from "lucide-react-native";
import { useTheme } from "./theme";

type Child = { children?: React.ReactNode };
export function T({
  children,
  size = 16,
  bold = false,
  color,
  flex = false,
  lines,
}: Child & {
  lines?: number;
  size?: number;
  bold?: boolean;
  color?: string;
  flex?: boolean;
}) {
  let c = useTheme();
  return (
    <Text
      selectable={false}
      numberOfLines={lines}
      style={{
        color: color || c.ink,
        fontSize: size,
        lineHeight: Math.ceil(size * (size >= 20 ? 1.18 : 1.38)),
        fontWeight: bold ? "700" : "400",
        letterSpacing: size > 22 ? -1 : 0,
        flex: flex ? 1 : undefined,
        fontVariant: ["tabular-nums"],
      }}
    >
      {children}
    </Text>
  );
}
export function Row({ children, wrap = false }: Child & { wrap?: boolean }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 8,
        flexWrap: wrap ? "wrap" : "nowrap",
      }}
    >
      {children}
    </View>
  );
}
export function Card({ children, style }: Child & { style?: ViewStyle }) {
  let c = useTheme();
  return (
    <View
      style={{
        backgroundColor: c.card,
        padding: 16,
        gap: 12,
        borderRadius: 14,
        borderColor: c.line,
        borderWidth: 1,
        ...style,
      }}
    >
      {children}
    </View>
  );
}
export function Btn({
  label,
  accessibilityLabel,
  onPress,
  icon: Icon,
  primary,
  quiet,
  danger,
  only,
  disabled,
  flex,
}: {
  label: string;
  accessibilityLabel?: string;
  onPress: () => void;
  icon?: LucideIcon;
  primary?: boolean;
  quiet?: boolean;
  danger?: boolean;
  only?: boolean;
  disabled?: boolean;
  flex?: boolean;
}) {
  let c = useTheme(),
    destructive = c.danger,
    color = danger && !primary
      ? destructive
      : primary
        ? c.onBrand
        : c.brand;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      disabled={disabled}
      accessibilityState={{ disabled: !!disabled }}
      onPress={onPress}
      style={({ pressed }) => ({
        flex: flex ? 1 : undefined,
        alignSelf: flex ? "stretch" : undefined,
        minHeight: primary && !only ? 52 : 44,
        maxWidth: "100%",
        minWidth: 44,
        paddingHorizontal: only ? 4 : quiet ? 6 : flex ? 8 : 12,
        paddingVertical: 6,
        borderRadius: 11,
        backgroundColor: primary
          ? danger ? destructive : c.brand
          : quiet ? "transparent" : c.soft,
        opacity: disabled ? 0.45 : pressed ? 0.78 : 1,
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 6,
      })}
    >
      {Icon && <Icon size={20} color={color} />}
      {!only && (
        <Text
          style={{
            flexShrink: 1,
            fontSize: primary ? 16 : 14,
            fontWeight: "700",
            textAlign: "center",
            color,
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export function Toggle(props: SwitchProps) {
  const c = useTheme();
  return (
    <Switch
      trackColor={{ true: c.brand, false: c.line }}
      thumbColor={props.value && c.dark ? c.bg : c.card}
      {...(Platform.OS === "web" && { activeThumbColor: c.card })}
      {...props}
    />
  );
}
export function Field(p: TextInputProps) {
  const [focused, focus] = useState(false);
  let c = useTheme();
  return (
    <TextInput
      placeholderTextColor={c.muted}
      accessibilityLabel={p.placeholder}
      selectionColor={c.brand}
      {...p}
      onFocus={(e) => {
        focus(true);
        p.onFocus?.(e);
      }}
      onBlur={(e) => {
        focus(false);
        p.onBlur?.(e);
      }}
      style={[
        {
          minWidth: 0,
          minHeight: 48,
          padding: 14,
          paddingHorizontal: 16,
          borderWidth: 1,
          borderColor: c.fieldEdge,
          borderRadius: 11,
          backgroundColor: c.card,
          color: c.ink,
          fontSize: 16,
        },
        p.style,
        focused && {
          borderColor: c.brand,
          boxShadow: "0 0 0 2px " + c.brand + "33",
        },
      ]}
    />
  );
}
export function OptionField({
  label,
  icon: Icon,
  items,
  value,
  set,
}: {
  label: string;
  icon?: LucideIcon;
  items: string[];
  value: string;
  set: (s: string) => void;
}) {
  const c = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const available = (Math.min(width, 720) - 66) / fontScale;
  const columns =
    items.length === 3 && available >= 240
      ? 3
      : available < (items.some((s) => s.length > 12) ? 280 : 210)
        ? 1
        : 2;
  return (
    <View style={{ gap: 8 }}>
      <Row>
        {Icon && <Icon size={18} color={c.brand} />}
        <T bold flex>
          {label}
        </T>
      </Row>
      {Array.from({ length: Math.ceil(items.length / columns) }, (_, row) => (
        <View key={row} style={{ flexDirection: "row", gap: 8 }}>
          {items.slice(row * columns, (row + 1) * columns).map((item) => {
            const selected = value === item;
            return (
              <Pressable
                key={item}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => set(item)}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight: 44,
                  justifyContent: "center",
                  padding: 6,
                  borderRadius: 12,
                  borderWidth: 1,
                  borderColor: selected ? c.brand : c.line,
                  backgroundColor: selected ? c.soft : c.card,
                  opacity: pressed ? 0.65 : 1,
                })}
              >
                <Text
                  style={{
                    textAlign: "center",
                    color: selected ? c.brand : c.muted,
                    fontWeight: selected ? "700" : "500",
                    fontSize: 14,
                  }}
                >
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function Step({
  title,
  n,
  set,
  min = 1,
  max = 999,
  inline = false,
}: {
  title: string;
  n: number;
  set: (v: number) => void;
  min?: number;
  max?: number;
  // Label left, value/stepper right (used on the Modes screen).
  inline?: boolean;
}) {
  let [draft, edit] = useState<string>();
  const controls = (
    <Row>
      <Btn
        label="−"
        accessibilityLabel={"Decrease " + title}
        disabled={n <= min}
        onPress={() => set(n - 1)}
      />
      <Field
        accessibilityLabel={title}
        style={
          inline
            ? { width: 64, textAlign: "center" }
            : { flex: 1, width: 0, textAlign: "center" }
        }
        keyboardType="number-pad"
        inputMode="numeric"
        maxLength={String(max).length}
        selectTextOnFocus
        value={draft ?? String(n)}
        onChangeText={(v) => {
          if (!/^\d*$/.test(v)) return;
          edit(v);
          if (Number.isInteger(+v) && +v >= min && +v <= max) set(+v);
        }}
        onBlur={() => edit(undefined)}
      />
      <Btn
        label="+"
        accessibilityLabel={"Increase " + title}
        disabled={n >= max}
        onPress={() => set(n + 1)}
      />
    </Row>
  );
  if (inline)
    return (
      <Row>
        <T bold flex>
          {title}
        </T>
        {controls}
      </Row>
    );
  return (
    <View style={{ gap: 8 }}>
      <T bold>{title}</T>
      {controls}
    </View>
  );
}
