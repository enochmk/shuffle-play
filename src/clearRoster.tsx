import { useApp } from "./state";
import { Btn, Row, Sheet, T, useTheme } from "./ui";

export function ClearRosterSheet({
  close,
  onCleared,
}: {
  close: () => void;
  onCleared?: () => void;
}) {
  const { data, patch } = useApp();
  const c = useTheme();
  const count = data.players.length;
  const unsaved =
    data.current && !data.history.some((h) => h.id === data.current?.id);

  function clear() {
    patch({
      players: [],
      current: null,
      title: "Matchday",
      matchDate: "",
      config: data.prefs.defaults,
    });
    onCleared?.();
    close();
  }

  return (
    <Sheet title="Clear roster?" close={close}>
      <T>
        {count
          ? "This will remove " +
            (count === 1 ? "1 player" : "all " + count + " players") +
            " from the roster and reset team settings."
          : "This will reset team settings and return you to an empty roster."}
        {unsaved && " You’ll also lose the unsaved draw."}
      </T>
      <T color={c.muted}>Saved groups and history will stay on this device.</T>
      <Row>
        <Btn flex label="Cancel" onPress={close} />
        <Btn flex primary danger label="Clear roster" onPress={clear} />
      </Row>
    </Sheet>
  );
}
