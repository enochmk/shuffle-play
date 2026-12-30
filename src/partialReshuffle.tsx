import { Pressable, View } from "react-native";
import { CheckCircle2, Circle, Undo2 } from "lucide-react-native";
import { Card, T, Btn, Row, Sheet, useTheme, Toggle } from "./ui";
import type { ReshuffleSummary } from "./partial";
import type { Session } from "./draw";

export function ReshuffleSummaryCard({ summary, onDismiss, onViewChanges, onUndo }: {
  summary: ReshuffleSummary;
  onDismiss: () => void;
  onViewChanges: () => void;
  onUndo: () => void;
}) {
  return (
    <Card>
      <Row>
        <T bold flex>
          ✓ Partial reshuffle complete
        </T>
        <Btn label="Dismiss" quiet onPress={onDismiss} />
      </Row>
      {[
        ["Teams reshuffled", summary.teamsReshuffled],
        ["Teams unchanged", summary.teamsUnchanged],
        ["Players moved", summary.playersMoved],
        ["Players retained", summary.playersRetained],
        ["Captains preserved", summary.captainsPreserved],
        ["Substitutes changed", summary.substitutesChanged],
      ].map(([label, count]) => (
        <Row key={label}>
          <T flex>{label}</T>
          <T bold>{count}</T>
        </Row>
      ))}
      <Row>
        <Btn label="View changes" onPress={onViewChanges} />
        <Btn label="Undo" icon={Undo2} onPress={onUndo} />
      </Row>
    </Card>
  );
}

export function PartialReshuffleSheet(props: {
  s: Session;
  ids: string[];
  locked: string[];
  selectedIds: string[];
  onToggle: (id: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  includeSubs: boolean;
  onIncludeSubs: (v: boolean) => void;
  keepCaptains: boolean;
  onKeepCaptains: (v: boolean) => void;
  respectLocks: boolean;
  onRespectLocks: (v: boolean) => void;
  quick: boolean;
  canRun: boolean;
  partialMessage: string;
  onClose: () => void;
  onRun: () => void;
}) {
  const c = useTheme();
  const { s, ids, locked, selectedIds } = props;
  return (
    <Sheet title="Partial reshuffle" close={props.onClose}>
      <T color={c.muted}>
        Select teams to reshuffle. Other teams will remain unchanged.
      </T>
      <Card style={{ gap: 4 }}>
        {s.teams.map((t, i) => {
          const isLocked = locked.includes(ids[i]),
            on = selectedIds.includes(ids[i]);
          return (
            <Pressable
              key={ids[i]}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: isLocked }}
              disabled={isLocked}
              onPress={() => props.onToggle(ids[i])}
              style={({ pressed }) => ({
                minHeight: 44,
                justifyContent: "center",
                opacity: isLocked ? 0.5 : pressed ? 0.65 : 1,
              })}
            >
              <Row>
                {on ? (
                  <CheckCircle2 color={c.brand} />
                ) : (
                  <Circle color={c.muted} />
                )}
                <View
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: 6,
                    backgroundColor: t.color,
                  }}
                />
                <T flex bold={on}>
                  {t.name}
                  {isLocked ? " · locked" : ""}
                </T>
                <T size={13} color={c.muted}>{t.players.length} players</T>
              </Row>
            </Pressable>
          );
        })}
        <Row>
          <Btn
            flex
            label="Select all"
            onPress={() => props.onSelectAll()}
          />
          <Btn flex label="Clear all" onPress={props.onClearAll} />
        </Row>
      </Card>
      <Card style={{ gap: 16 }}>
        <Row>
          <T flex>Include substitutes</T>
          <Toggle
            accessibilityLabel="Include substitutes"
            disabled={!s.bench.length}
            value={props.includeSubs}
            onValueChange={props.onIncludeSubs}
          />
        </Row>
        {!props.quick && (
          <>
            <Row>
              <T flex>Keep captains in place</T>
              <Toggle
                accessibilityLabel="Keep captains in place"
                value={props.keepCaptains}
                onValueChange={props.onKeepCaptains}
              />
            </Row>
            <Row>
              <T flex>Respect player locks</T>
              <Toggle
                accessibilityLabel="Respect player locks"
                value={props.respectLocks}
                onValueChange={props.onRespectLocks}
              />
            </Row>
          </>
        )}
      </Card>
      <T bold>
        {selectedIds.length} teams selected{"\n"}
        {selectedIds.reduce(
          (n2, id) =>
            n2 + (s.teams[ids.indexOf(id)]?.players.length ?? 0),
          0,
        ) + (props.includeSubs ? s.bench.length : 0)}{" "}
        players will be reshuffled{"\n"}{s.teams.length - selectedIds.length}{" "}
        teams will remain unchanged
      </T>
      {!!props.partialMessage && <T color={c.brand}>{props.partialMessage}</T>}
      <Row>
        <Btn label="Cancel" quiet onPress={props.onClose} />
        <Btn
          flex
          primary
          label={"Reshuffle " + selectedIds.length + " teams"}
          disabled={!props.canRun}
          onPress={props.onRun}
        />
      </Row>
    </Sheet>
  );
}

export function ChangesSheet({ summary, onClose }: {
  summary: ReshuffleSummary;
  onClose: () => void;
}) {
  const c = useTheme();
  return (
    <Sheet title="What changed" close={onClose}>
      {summary.moved.length ? (
        <Card>
          {summary.moved.map((m) => (
            <Row key={m.id}>
              <T bold flex>{m.name}</T>
              <T flex color={c.muted}>{m.from} → {m.to}</T>
            </Row>
          ))}
        </Card>
      ) : (
        <T>No players changed teams.</T>
      )}
      <Btn primary label="Done" onPress={onClose} />
    </Sheet>
  );
}
