import { Platform, View, Text, ScrollView, Pressable, Modal } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { CircleHelp, Info, TriangleAlert } from "lucide-react-native";
import { resolveDialog, useDialog } from "./dialogs";
import { pitch, useTheme } from "./theme";
import { Btn, Row, T } from "./controls";

export function DialogCard({ dialog }: { dialog: NonNullable<ReturnType<typeof useDialog>> }) {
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
          backgroundColor: c.card, borderRadius: 18, padding: 20, gap: 18,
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
      <View style={{ flex: 1, backgroundColor: pitch.scrim }}>
        <DialogCard dialog={dialog} />
      </View>
    </Modal>
  );
}
