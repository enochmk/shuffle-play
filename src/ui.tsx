import React, { createContext, useContext, useState } from "react";
import {
  Platform,
  Switch,
  Image,
  useWindowDimensions,
  View,
  Text,
  TextInput,
  Pressable,
  ScrollView,
  Modal,
  Keyboard,
  type SwitchProps,
  type TextInputProps,
  type ViewStyle,
} from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { resolveDialog, useDialog } from "./dialogs";
import { CircleHelp, Info, TriangleAlert, X, type LucideIcon } from "lucide-react-native";
export const light = {
  bg: "#F4F6F3",
  card: "#ffffff",
  ink: "#112922",
  muted: "#586962",
  line: "#dce5df",
  brand: "#087451",
  soft: "#e1f5e9",
  starterBg: "#ECFDF3",
  starterFg: "#087F56",
  starterBorder: "#A7E8C4",
  benchBg: "#FFF1F1",
  benchFg: "#B42318",
  benchBorder: "#FECDCA",
  dark: false,
};
export const night = {
  bg: "#0c1512",
  card: "#17251f",
  ink: "#f4faf6",
  muted: "#adbbb5",
  line: "#32473e",
  brand: "#6ee7b7",
  soft: "#204736",
  starterBg: "#102D20",
  starterFg: "#6EE7B7",
  starterBorder: "#245D42",
  benchBg: "#321B1D",
  benchFg: "#FDA29B",
  benchBorder: "#71363B",
  dark: true,
};
export const Theme = createContext(light);
export function useTheme() {
  return useContext(Theme);
}
type Child = { children?: React.ReactNode };
export function T({
  children,
  size = 15,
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
        borderRadius: 20,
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
    destructive = c.dark ? "#ffa79a" : "#b33228",
    color = danger && !primary
      ? destructive
      : primary
        ? c.dark
          ? "#09231c"
          : "white"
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
        borderRadius: 14,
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
          borderColor: c.line,
          borderRadius: 14,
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
// Reserve real scroll space below the last field while the keyboard is open.
// The roster and its line numbers share this scroll surface.
const formScrollProps = {
  mode: "layout",
  extraKeyboardSpace: 32,
  keyboardDismissMode: "none",
  keyboardShouldPersistTaps: "handled",
} as const;

export function Page({
  title,
  children,
  footer,
  right,
  left,
}: Child & {
  title: string;
  footer?: React.ReactNode;
  right?: React.ReactNode;
  left?: React.ReactNode;
}) {
  let c = useTheme();
  const [footerHeight, setFooterHeight] = useState(0);
  return (
    <SafeAreaView
      edges={["top", "left", "right"]}
      style={{ flex: 1, backgroundColor: c.bg }}
    >
      <View
        style={{ flex: 1, width: "100%", maxWidth: 720, alignSelf: "center" }}
      >
        <View style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
          <Row>
            {left}
            {title === "ShufflePlay" && (
              <Image
                source={require("../assets/icon.png")}
                style={{ width: 42, height: 42, borderRadius: 12 }}
              />
            )}
            <T size={left ? 24 : 28} bold flex lines={2}>
              {title}
            </T>
            {right}
          </Row>
        </View>
        <KeyboardAwareScrollView
          {...formScrollProps}
          bottomOffset={32 + (footer ? footerHeight : 0)}
          contentContainerStyle={{
            paddingHorizontal: 16,
            gap: 14,
            paddingBottom: 24,
          }}
        >
          {children}
        </KeyboardAwareScrollView>
        {footer && (
          <KeyboardStickyView
            onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
            style={{
              padding: 14,
              gap: 8,
              backgroundColor: c.card,
              borderTopWidth: 1,
              borderColor: c.line,
            }}
          >
            {footer}
          </KeyboardStickyView>
        )}
      </View>
    </SafeAreaView>
  );
}
function DialogCard({ dialog }: { dialog: NonNullable<ReturnType<typeof useDialog>> }) {
  const c = useTheme();
  const Icon = dialog.danger ? TriangleAlert : dialog.accept ? CircleHelp : Info;
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 20 }}>
      <Pressable
        accessible={false}
        style={{ position: "absolute", inset: 0 }}
        onPress={() => resolveDialog(dialog)}
      />
      <View
        accessibilityViewIsModal
        style={{
          width: "100%", maxWidth: 420, maxHeight: "90%", alignSelf: "center",
          backgroundColor: c.card, borderRadius: 24, padding: 20, gap: 18,
        }}
      >
        <Row>
          <View style={{
            backgroundColor: dialog.danger ? c.benchBg : c.soft,
            borderRadius: 14, padding: 10,
          }}>
            <Icon size={24} color={dialog.danger ? c.benchFg : c.brand} />
          </View>
          <T bold flex size={20}>
            {dialog.accept ? "Please confirm" : "ShufflePlay"}
          </T>
        </Row>
        <ScrollView style={{ flexGrow: 0 }} keyboardDismissMode={Platform.OS === "ios" ? "interactive" : "on-drag"}
          keyboardShouldPersistTaps="handled">
          <Text accessibilityRole="alert" style={{ color: c.ink, fontSize: 17, lineHeight: 24 }}>
            {dialog.message}
          </Text>
        </ScrollView>
        <Row>
          {!!dialog.accept && <Btn flex label="Cancel" onPress={() => resolveDialog(dialog)} />}
          <Btn
            flex primary danger={dialog.danger} label={dialog.label}
            onPress={() => resolveDialog(dialog, true)}
          />
        </Row>
      </View>
    </View>
  );
}

export function DialogHost() {
  const reduced = useReducedMotion();
  const dialog = useDialog();
  if (!dialog) return null;
  return (
    <Modal transparent animationType={reduced ? "none" : "fade"} onRequestClose={() => resolveDialog(dialog)}>
      <View style={{ flex: 1, backgroundColor: "#04191099" }}>
        <DialogCard dialog={dialog} />
      </View>
    </Modal>
  );
}

export function Sheet({
  title,
  close,
  children,
  footer,
}: Child & { title: string; close: () => void; footer?: React.ReactNode }) {
  let c = useTheme();
  const [footerHeight, setFooterHeight] = useState(0);
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const dialog = useDialog(true);
  const dismiss = () => {
    if (dialog) return resolveDialog(dialog);
    Keyboard.dismiss();
    close();
  };
  return (
    <Modal transparent animationType={reduced ? "none" : "fade"} onRequestClose={dismiss}>
      <View
        style={{
          flex: 1,
          backgroundColor: "#04191088",
          justifyContent: "flex-end",
        }}
      >
        {dialog && <DialogCard dialog={dialog} />}
        <Pressable
          accessibilityLabel="Close"
          style={{ flex: 1, display: dialog ? "none" : "flex" }}
          onPress={dismiss}
        />
        <View
          style={{
            display: dialog ? "none" : "flex",
            maxHeight: "90%",
            backgroundColor: c.bg,
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: Math.max(16, insets.bottom + 8),
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            width: "100%",
            maxWidth: 720,
            alignSelf: "center",
          }}
        >
          <View style={{ alignSelf: "center", width: 36, height: 4, borderRadius: 2, backgroundColor: c.line, marginBottom: 8 }} />
          <Row>
            <T size={23} bold flex>
              {title}
            </T>
            <Btn label="Close" only icon={X} onPress={dismiss} />
          </Row>
          <KeyboardAwareScrollView
            {...formScrollProps}
            bottomOffset={32 + (footer ? footerHeight : 0)}
            contentContainerStyle={{
              gap: 16,
              paddingTop: 12,
              paddingBottom: 20,
            }}
          >
            {children}
          </KeyboardAwareScrollView>
          {footer && (
            <KeyboardStickyView
              onLayout={(event) => setFooterHeight(event.nativeEvent.layout.height)}
              style={{ backgroundColor: c.bg, paddingTop: 12, borderTopWidth: 1, borderColor: c.line }}
            >
              {footer}
            </KeyboardStickyView>
          )}
        </View>
      </View>
    </Modal>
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
