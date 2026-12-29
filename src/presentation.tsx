import { useState, type ReactNode } from "react";
import { Pressable } from "react-native";
import { ArrowLeft, Shuffle, Share2 } from "lucide-react-native";
import { Page, Card, T, Btn, Row, Field } from "./ui";

export type PresentationEntry = {
  key: string;
  name: string;
  color: string;
  count: number;
  captainName?: string;
  locked?: boolean;
  isSubs?: boolean;
};

// List presentation screen: action buttons at the top, one card per team
// (and substitutes). Tapping a card opens that list on its own screen.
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
  const [drawName, setDrawName] = useState(title);
  return (
    <Page
      title={title || "Matchday"}
      right={<Btn label="Fixtures" onPress={onFixtures} />}
    >
      {quick && <T>Quick Mode · standard random draw</T>}
      <Row>
        <Btn flex primary label="Shuffle again" icon={Shuffle} onPress={onShuffleAgain} />
        <Btn label="Share" icon={Share2} onPress={onShare} />
      </Row>
      <Row wrap>
        <Btn label="Partial reshuffle" icon={Shuffle} onPress={onPartial} />
        <Btn label="Lock all teams" quiet onPress={onLockAll} />
        <Btn label="Unlock all teams" quiet onPress={onUnlockAll} />
      </Row>
      {hasPrevious && (
        <Btn label="Previous shuffle" icon={ArrowLeft} onPress={onPrevious} />
      )}
      <Row>
        <Field
          placeholder="Draw name"
          value={drawName}
          onChangeText={setDrawName}
          style={{ flex: 1 }}
        />
        <Btn
          label="Rename draw"
          disabled={!drawName.trim() || drawName.trim() === title}
          onPress={() => onRenameDraw(drawName.trim())}
        />
      </Row>
      <T bold>
        {total} players · {entries.filter((e) => !e.isSubs).length} teams ·{" "}
        {entries.find((e) => e.isSubs)?.count ?? 0} subs
      </T>
      <Row>
        <T flex>
          {movingName
            ? "Moving " + movingName + " — open a team to place them"
            : "Tap a team to view its full list"}
        </T>
        {movingName && <Btn label="Cancel" onPress={onCancelMove} />}
        {hasUndo && <Btn label="Undo" onPress={onUndo} />}
      </Row>
      {notice}
      {entries.map(
        (e, i) =>
          (e.count || movingName) && (
            <Pressable
              key={e.key}
              accessibilityRole="button"
              accessibilityLabel={"View " + e.name}
              onPress={() => onOpen(i)}
              style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
            >
              <Card
                style={{
                  padding: 14,
                  borderTopWidth: 5,
                  borderTopColor: e.color,
                  gap: 2,
                }}
              >
                <Row>
                  <T bold flex size={18}>
                    {e.name} · {e.count}
                  </T>
                  <T>{e.isSubs ? "Substitutes ›" : "View list ›"}</T>
                </Row>
                <T>
                  {e.captainName ? "Captain © " + e.captainName : ""}
                  {e.locked ? (e.captainName ? " · " : "") + "Locked team" : ""}
                  {!e.captainName && !e.locked
                    ? e.isSubs
                      ? "Waiting to play"
                      : "Tap to view the full list"
                    : ""}
                </T>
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
