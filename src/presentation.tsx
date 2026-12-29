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
}) {
  const c = useTheme();
  const [drawName, setDrawName] = useState(title);
  const [editing, setEditing] = useState(false);
  const teams = entries.filter((entry) => !entry.isSubs);
  const allLocked = teams.every((team) => team.locked);
  return (
    <Page
      title={title || "Matchday"}
      right={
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
      }
      footer={
        <Row>
          <Btn
            flex
            primary
            label="Shuffle again"
            icon={Shuffle}
            onPress={onShuffleAgain}
          />
          <Btn label="Share" icon={Share2} onPress={onShare} />
        </Row>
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
        <Btn flex label="Partial reshuffle" onPress={onPartial} />
      </Row>
      {hasPrevious && (
        <Btn label="Previous shuffle" icon={ArrowLeft} onPress={onPrevious} />
      )}
      <Row>
        <T bold size={19} flex>
          Teams
        </T>
        {hasUndo && <Btn label="Undo" onPress={onUndo} />}
        {movingName && <Btn label="Cancel" onPress={onCancelMove} />}
        {!allLocked && !movingName && (
          <Btn
            quiet
            only={hasUndo}
            icon={Lock}
            label="Lock all teams"
            onPress={onLockAll}
          />
        )}
        {teams.some((team) => team.locked) && !movingName && (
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
              accessibilityRole="button"
              accessibilityLabel={"View " + e.name}
              onPress={() => onOpen(i)}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <Card style={{ padding: 12 }}>
                <Row>
                  <Kit color={e.color} size={44} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <T bold size={17}>
                      {e.name}
                    </T>
                    <T size={13} color={c.muted}>
                      {e.count} {e.count === 1 ? "player" : "players"}
                      {e.captainName && " · Captain " + e.captainName}
                      {e.locked && " · Locked"}
                    </T>
                  </View>
                  {e.locked && <Lock size={16} color={c.muted} />}
                  <ChevronRight size={20} color={c.muted} />
                </Row>
              </Card>
            </Pressable>
          ),
      )}
      {!saved && <Btn label="Save to history" onPress={onSaveHistory} />}
      <Row>
        <Btn flex label="New draw" onPress={onNewDraw} />
        <Btn label="Clear roster" danger quiet onPress={onClearRoster} />
      </Row>
    </Page>
  );
}
