import React, { useState } from "react";
import { Image, Modal, View, Pressable, Keyboard } from "react-native";
import { KeyboardAwareScrollView, KeyboardStickyView } from "react-native-keyboard-controller";
import { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { X } from "lucide-react-native";
import { resolveDialog, useDialog } from "./dialogs";
import { pitch, useTheme } from "./theme";
import { Btn, Row, T } from "./controls";
import { DialogCard } from "./dialogHost";

type Child = { children?: React.ReactNode };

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
        <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16 }}>
          <Row>
            {left}
            {title === "ShufflePlay" && (
              <Image
                source={require("../assets/icon.png")}
                style={{ width: 38, height: 38, borderRadius: 12 }}
              />
            )}
            <T size={left ? 24 : 30} bold flex lines={2}>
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
            gap: 16,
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
          backgroundColor: pitch.scrim,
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
            borderTopLeftRadius: 20,
            borderTopRightRadius: 20,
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

