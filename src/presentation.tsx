import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import {
  ArrowLeft,
  Shuffle,
  Share2,
  Pencil,
  ChevronRight,
  Lock,
  Unlock,
  Trophy,
} from "lucide-react-native";
import { Page, Card, T, Btn, Row, Field, useTheme } from "./ui";
import { Kit } from "./kit";

export type PresentationEntry = {
  key: string;
  name: string;
  color: string;
  count: number;
  captainName?: string;
  locked?: boolean;
  isSubs?: boolean;
  players?: { id: string; name: string; captain?: boolean }[];
};

// Tapping a team opens its full roster.
export function PresentationScreen({
  title,
  total,
  entries,
  movingName,
  hasUndo,
  hasPrevious,
  quick,
  saved,
  notice,
  onOpen,
  onShuffleAgain,
  onShare,
  onPartial,
  onFixtures,
  onLockAll,
  onUnlockAll,
  onUndo,
  onCancelMove,
  onPrevious,
  onRenameDraw,
  onSaveHistory,
  onNewDraw,
  onClearRoster,
  readOnly = false,
  hideSave = false,
  confirmed = false,
  acceptLabel,
  onAccept,
  onBack,
}: {
  title: string;
  total: number;
  entries: PresentationEntry[];
  movingName?: string;
  hasUndo: boolean;
  hasPrevious: boolean;
  quick?: boolean;
  saved: boolean;
  notice?: ReactNode;
  onOpen: (index: number) => void;
  onShuffleAgain: () => void;
  onShare: () => void;
  onPartial: () => void;
  onFixtures: () => void;
  onLockAll: () => void;
  onUnlockAll: () => void;
  onUndo: () => void;
  onCancelMove: () => void;
  onPrevious: () => void;
  onRenameDraw: (title: string) => void;
  onSaveHistory: () => void;
  onNewDraw: () => void;
  onClearRoster: () => void;
  // Final results: full lists, no editing, no reshuffle.
  readOnly?: boolean;
  hideSave?: boolean;
  confirmed?: boolean;
  acceptLabel?: string;
  onAccept?: () => void;
  onBack?: () => void;
}) {
  const c = useTheme();
  const [drawName, setDrawName] = useState(title);
  const [editing, setEditing] = useState(false);
  const teams = entries.filter((entry) => !entry.isSubs);
  const allLocked = teams.every((team) => team.locked);
  return (
    <Page
      title={title || "Matchday"}
      left={
        onBack ? (
          <Btn quiet only icon={ArrowLeft} label="Back" onPress={onBack} />
        ) : undefined
      }
      right={
        readOnly ? (
          <Btn only quiet icon={Share2} label="Share teams" onPress={onShare} />
        ) : (
          <Btn
            only
            quiet
            icon={Pencil}
            label="Edit draw name"
            onPress={() => {
              setDrawName(title);
              setEditing(!editing);
            }}
          />
        )
      }
      footer={
        readOnly ? undefined : (
          <View style={{ gap: 8 }}>
            <Row>
              <Btn
                flex
                primary={!onAccept}
                label="Shuffle again"
                icon={Shuffle}
                onPress={onShuffleAgain}
              />
              {/* No sharing before acceptance: the draw is not official yet. */}
              {!onAccept && <Btn label="Share" icon={Share2} onPress={onShare} />}
            </Row>
            {!!onAccept && (
              <Btn flex primary label={acceptLabel ?? "Accept"} onPress={onAccept} />
            )}
          </View>
        )
      }
    >
      {editing && (
        <Card>
          <T bold>Draw name</T>
          <Field
            placeholder="Draw name"
            value={drawName}
            onChangeText={setDrawName}
          />
          <Row>
            <Btn quiet label="Cancel" onPress={() => setEditing(false)} />
            <Btn
              flex
              primary
              label="Rename draw"
              disabled={!drawName.trim() || drawName.trim() === title}
              onPress={() => {
                onRenameDraw(drawName.trim());
                setEditing(false);
              }}
            />
          </Row>
        </Card>
      )}
      <View style={{ gap: 6 }}>
        {confirmed && (
          <T bold color={c.starterFg}>
            ✓ Teams confirmed
          </T>
        )}
        <T bold size={16}>
          {total} players · {teams.length} teams ·{" "}
          {entries.find((e) => e.isSubs)?.count ?? 0} subs
        </T>
        {quick && (
          <T color={c.muted} size={13}>
            Quick Mode · Random draw
          </T>
        )}
        {notice}
      </View>
      <Row>
        <Btn flex label="Fixtures" icon={Trophy} onPress={onFixtures} />
        {readOnly ? (
          <Btn flex label="Share teams" icon={Share2} onPress={onShare} />
        ) : (
          <Btn flex label="Partial reshuffle" onPress={onPartial} />
        )}
      </Row>
      {!readOnly && hasPrevious && (
        <Btn label="Previous shuffle" icon={ArrowLeft} onPress={onPrevious} />
      )}
      <Row>
        <T bold size={19} flex>
          Teams
        </T>
        {!readOnly && hasUndo && <Btn label="Undo" onPress={onUndo} />}
        {movingName && <Btn label="Cancel" onPress={onCancelMove} />}
        {!readOnly && !allLocked && !movingName && (
          <Btn
            quiet
            only={hasUndo}
            icon={Lock}
            label="Lock all teams"
            onPress={onLockAll}
          />
        )}
        {!readOnly && teams.some((team) => team.locked) && !movingName && (
          <Btn
            quiet
            icon={Unlock}
            only={!allLocked || hasUndo}
            label="Unlock all teams"
            onPress={onUnlockAll}
          />
        )}
      </Row>
      {movingName && (
        <T color={c.brand} bold>
          Moving {movingName} · Choose a team
        </T>
      )}
      {entries.map(
        (e, i) =>
          (e.count > 0 || !!movingName) && (
            <Pressable
              key={e.key}
              accessibilityRole={readOnly ? undefined : "button"}
              accessibilityLabel={readOnly ? undefined : "View " + e.name}
              disabled={readOnly}
              onPress={() => onOpen(i)}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <Card
                style={{
                  padding: 12,
                  ...(e.isSubs
                    ? {
                        backgroundColor: c.benchBg,
                        borderColor: c.benchBorder,
                      }
                    : {}),
                }}
              >
                <Row>
                  <Kit color={e.color} size={44} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T bold size={17} color={e.isSubs ? c.benchFg : undefined}>
                      {e.name}
                      {e.isSubs ? " — playing order" : ""}
                    </T>
                    <T size={13} color={e.isSubs ? c.benchFg : c.muted}>
                      {e.count} {e.count === 1 ? "player" : "players"}
                      {e.captainName && " · Captain " + e.captainName}
                      {e.locked && " · Locked"}
                    </T>
                  </View>
                  {e.locked && <Lock size={16} color={c.muted} />}
                  {!readOnly && <ChevronRight size={20} color={c.muted} />}
                </Row>
                {!!e.players?.length && (
                  <View style={{ gap: 2, paddingTop: 8 }}>
                    {e.players.map((p, j) => (
                      <Row key={p.id}>
                        <T size={13} color={c.muted}>
                          {j + 1}.
                        </T>
                        <T flex>
                          {p.name}
                          {p.captain ? " ©" : ""}
                          {e.isSubs && j === 0 ? " · Next to play" : ""}
                        </T>
                      </Row>
                    ))}
                  </View>
                )}
              </Card>
            </Pressable>
          ),
      )}
      {!saved && !hideSave && (
        <Btn label="Save to history" onPress={onSaveHistory} />
      )}
      <Row>
        <Btn flex label="New draw" onPress={onNewDraw} />
        {!readOnly && (
          <Btn label="Clear roster" danger quiet onPress={onClearRoster} />
        )}
      </Row>
    </Page>
  );
}
