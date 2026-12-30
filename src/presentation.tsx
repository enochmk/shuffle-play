import { useState, type ReactNode } from "react";
import { View } from "react-native";
import {
  ArrowLeft,
  Share2,
  Pencil,
  Unlock,
  Shuffle,
} from "lucide-react-native";
import { Page, Card, T, Btn, Row, Field, useTheme } from "./ui";
import { TeamEntryCard } from "./teamEntry";

export { PlayerGroup } from "./teamEntry";

export type PresentationEntry = {
  key: string;
  name: string;
  color: string;
  count: number;
  captainName?: string;
  locked?: boolean;
  isSubs?: boolean;
  substitutes?: { id: string; name: string }[];
  players?: { id: string; name: string; captain?: boolean }[];
};

type Actions = {
  onShuffleAgain: () => void;
  onShare: () => void;
  onFixtures: () => void;
  onDone: () => void;
  onClearRoster: () => void;
  onAccept?: () => void;
};

function PresentationFooter({ readOnly, actions }: { readOnly: boolean; actions: Actions }) {
  if (readOnly) {
    return (
      <Row>
        <Btn flex label="Fixtures" onPress={actions.onFixtures} />
        <Btn flex label="Share teams" onPress={actions.onShare} />
        <Btn flex primary label="Done" onPress={actions.onDone} />
      </Row>
    );
  }
  return (
    <Row>
      <Btn flex label="Clear roster" danger onPress={actions.onClearRoster} />
      <Btn
        flex
        primary={!actions.onAccept}
        label="Shuffle again"
        onPress={actions.onShuffleAgain}
      />
      {actions.onAccept ? (
        <Btn flex primary label="Next" onPress={actions.onAccept} />
      ) : (
        <Btn flex label="Share" icon={Share2} onPress={actions.onShare} />
      )}
    </Row>
  );
}

function DrawNameEditor({ title, onRename, onClose }: {
  title: string;
  onRename: (title: string) => void;
  onClose: () => void;
}) {
  const [drawName, setDrawName] = useState(title);
  return (
    <Card>
      <T bold>Draw name</T>
      <Field
        placeholder="Draw name"
        value={drawName}
        onChangeText={setDrawName}
      />
      <Row>
        <Btn quiet label="Cancel" onPress={onClose} />
        <Btn
          flex
          primary
          label="Rename draw"
          disabled={!drawName.trim() || drawName.trim() === title}
          onPress={() => {
            onRename(drawName.trim());
            onClose();
          }}
        />
      </Row>
    </Card>
  );
}

// Tapping a team opens its full roster.
export function PresentationScreen({
  title,
  total,
  entries,
  movingName,
  hasUndo,
  hasPrevious,
  quick,
  notice,
  onOpen,
  onShuffleAgain,
  onShare,
  onPartial,
  onFixtures,
  onUnlockAll,
  onUndo,
  onCancelMove,
  onPrevious,
  onRenameDraw,
  onDone,
  onClearRoster,
  readOnly = false,
  confirmed = false,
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
  notice?: ReactNode;
  onOpen: (index: number) => void;
  onShuffleAgain: () => void;
  onShare: () => void;
  onPartial: () => void;
  onFixtures: () => void;
  onUnlockAll: () => void;
  onUndo: () => void;
  onCancelMove: () => void;
  onPrevious: () => void;
  onRenameDraw: (title: string) => void;
  onDone: () => void;
  onClearRoster: () => void;
  // Final results: full lists, no editing, no reshuffle.
  readOnly?: boolean;
  confirmed?: boolean;
  onAccept?: () => void;
  onBack?: () => void;
}) {
  const c = useTheme();
  const [editing, setEditing] = useState(false);
  const teams = entries.filter((entry) => !entry.isSubs);
  const subs = entries.reduce(
    (n, e) => n + (e.isSubs ? e.count : e.substitutes?.length ?? 0), 0,
  );
  const actions: Actions = { onShuffleAgain, onShare, onFixtures, onDone, onClearRoster, onAccept };
  return (
    <Page
      title={title || "Matchday"}
      left={
        onBack ? (
          <Btn quiet only icon={ArrowLeft} label="Back" onPress={onBack} />
        ) : undefined
      }
      right={
        !readOnly && (
          <Btn
            only
            quiet
            icon={Pencil}
            label="Edit draw name"
            onPress={() => setEditing(!editing)}
          />
        )
      }
      footer={<PresentationFooter readOnly={readOnly} actions={actions} />}
    >
      {editing && (
        <DrawNameEditor
          title={title}
          onRename={onRenameDraw}
          onClose={() => setEditing(false)}
        />
      )}
      <View style={{ gap: 4, paddingLeft: 12, borderLeftWidth: 3, borderLeftColor: c.brand }}>
        {confirmed && (
          <T bold color={c.starterFg}>
            ✓ Teams confirmed
          </T>
        )}
        <T bold size={16}>
          {total} players · {teams.length} teams ·{" "}
          {subs} {subs === 1 ? "sub" : "subs"}
        </T>
        {quick && (
          <T color={c.muted} size={13}>
            Random draw in Quick Mode
          </T>
        )}
        {notice}
      </View>
      {!readOnly && hasPrevious && (
        <Btn label="Previous shuffle" icon={ArrowLeft} onPress={onPrevious} />
      )}
      <Row wrap>
        <T bold size={19} flex>
          Teams
        </T>
        {!readOnly && hasUndo && <Btn label="Undo" onPress={onUndo} />}
        {movingName && <Btn label="Cancel" onPress={onCancelMove} />}
        {!readOnly && !movingName && (
          <Btn
            quiet
            icon={Shuffle}
            label="Partial reshuffle"
            onPress={onPartial}
          />
        )}
        {!readOnly && teams.some((team) => team.locked) && !movingName && (
          <Btn
            quiet
            icon={Unlock}
            only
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
      {entries.map((e, i) => (
        <TeamEntryCard
          key={e.key}
          entry={e}
          readOnly={readOnly}
          moving={!!movingName}
          onOpen={() => onOpen(i)}
        />
      ))}
    </Page>
  );
}
