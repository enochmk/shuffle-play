import { memo, useState } from "react";
import { Pressable } from "react-native";
import { ArrowLeft, Lock, Unlock, Pencil } from "lucide-react-native";
import { Page, Card, T, Btn, Row, Field, useTheme } from "./ui";
import { colors, type Player } from "./draw";

const PlayerRow = memo(function PlayerRow({
  p,
  rank,
  selected,
  captain,
  moved,
  soft,
  muted,
  onPress,
}: {
  p: Player;
  rank: number;
  selected: boolean;
  captain: boolean;
  moved: boolean;
  soft: string;
  muted: string;
  onPress: (p: Player) => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      style={({ pressed }) => ({
        minHeight: 44,
        justifyContent: "center",
        padding: 4,
        borderRadius: 8,
        backgroundColor: selected || moved ? soft : "transparent",
        opacity: pressed ? 0.6 : 1,
      })}
      onPress={() => onPress(p)}
    >
      <Row>
        <T size={12} color={muted}>
          {rank}
        </T>
        <T flex>
          {p.name}
          {captain ? " (C)" : ""}
        </T>
      </Row>
    </Pressable>
  );
});

// One team's (or the substitutes') full list, on its own screen.
export function TeamDetailScreen({
  name,
  players,
  captainId,
  isSubs,
  locked,
  nameDraft,
  colorDraft,
  teamColor,
  onName,
  onColor,
  onSaveEdit,
  movingName,
  canMoveHere,
  selectedId,
  movedIds,
  onBack,
  onToggleLock,
  onPressPlayer,
  onMoveHere,
  onCancelMove,
}: {
  name: string;
  players: Player[];
  captainId?: string;
  isSubs: boolean;
  locked?: boolean;
  nameDraft?: string;
  colorDraft?: string;
  teamColor: string;
  onName?: (v: string) => void;
  onColor?: (v: string) => void;
  onSaveEdit?: () => void;
  movingName?: string;
  canMoveHere: boolean;
  selectedId: string;
  movedIds: Set<string>;
  onBack: () => void;
  onToggleLock?: () => void;
  onPressPlayer: (p: Player) => void;
  onMoveHere: () => void;
  onCancelMove: () => void;
}) {
  const c = useTheme();
  const [editing, setEditing] = useState(false);
  return (
    <Page
      title={name}
      left={<Btn label="Back" only quiet icon={ArrowLeft} onPress={onBack} />}
      right={
        onToggleLock ? (
          <Row>
            <Btn
              label="Edit team"
              icon={Pencil}
              quiet
              only
              onPress={() => {
                onName?.(name);
                onColor?.(teamColor);
                setEditing(!editing);
              }}
            />
            <Btn
              label={(locked ? "Unlock team " : "Lock team ") + name}
              icon={locked ? Lock : Unlock}
              only
              quiet
              onPress={onToggleLock}
            />
          </Row>
        ) : undefined
      }
    >
      {editing && !isSubs && onSaveEdit && (
        <Card>
          <T bold>Team name</T>
          <Field
            placeholder="Team name"
            value={nameDraft}
            onChangeText={onName}
          />
          <T bold>Team colour</T>
          <Row wrap>
            {colors.map((v) => (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityState={{ selected: v === colorDraft }}
                accessibilityLabel={v}
                onPress={() => onColor?.(v)}
                style={({ pressed }) => ({
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  backgroundColor: v,
                  borderWidth: v === colorDraft ? 4 : 0,
                  borderColor: c.ink,
                  opacity: pressed ? 0.6 : 1,
                })}
              />
            ))}
          </Row>
          <Btn
            primary
            label="Save team name and colour"
            disabled={!nameDraft?.trim()}
            onPress={() => {
              onSaveEdit();
              setEditing(false);
            }}
          />
        </Card>
      )}
      <Row>
        <T flex color={c.muted}>
          {movingName
            ? "Swap " + movingName + " or choose a destination"
            : "Tap a name to swap or move players"}
        </T>
        {movingName && <Btn label="Cancel" onPress={onCancelMove} />}
      </Row>
      <Card
        style={{
          padding: 16,
          borderTopWidth: 5,
          borderTopColor: isSubs ? c.muted : editing ? colorDraft : teamColor,
          gap: 2,
        }}
      >
        <T bold size={17}>
          {name} · {players.length}
        </T>
        {players.map((p, j) => (
          <PlayerRow
            key={p.id}
            p={p}
            rank={j + 1}
            selected={selectedId === p.id}
            captain={p.id === captainId}
            moved={movedIds.has(p.id)}
            soft={c.soft}
            muted={c.muted}
            onPress={onPressPlayer}
          />
        ))}
        {!players.length && <T color={c.muted}>No players yet.</T>}
      </Card>
      <Row>
        <Btn flex label="Back to all teams" icon={ArrowLeft} onPress={onBack} />
        {movingName && canMoveHere && (
          <Btn flex primary label="Move here" onPress={onMoveHere} />
        )}
      </Row>
    </Page>
  );
}
