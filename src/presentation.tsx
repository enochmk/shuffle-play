import { useState, type ReactNode } from "react";
import { Pressable, View } from "react-native";
import {
  ArrowLeft,
  Share2,
  Pencil,
  ChevronRight,
  Lock,
  Unlock,
  Shuffle,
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
  substitutes?: { id: string; name: string }[];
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
  const [drawName, setDrawName] = useState(title);
  const [editing, setEditing] = useState(false);
  const teams = entries.filter((entry) => !entry.isSubs);
  const subs = entries.reduce(
    (n, e) => n + (e.isSubs ? e.count : e.substitutes?.length ?? 0), 0,
  );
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
            onPress={() => {
              setDrawName(title);
              setEditing(!editing);
            }}
          />
        )
      }
      footer={
        readOnly ? (
          <Row>
            <Btn flex label="Fixtures" onPress={onFixtures} />
            <Btn flex label="Share teams" onPress={onShare} />
            <Btn flex primary label="Done" onPress={onDone} />
          </Row>
        ) : (
          <Row>
            <Btn flex label="Clear roster" danger onPress={onClearRoster} />
            <Btn
              flex
              primary={!onAccept}
              label="Shuffle again"
              onPress={onShuffleAgain}
            />
            {onAccept ? (
              <Btn flex primary label="Next" onPress={onAccept} />
            ) : (
              <Btn flex label="Share" icon={Share2} onPress={onShare} />
            )}
          </Row>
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
          {subs} {subs === 1 ? "sub" : "subs"}
        </T>
        {quick && (
          <T color={c.muted} size={13}>
            Quick Mode · Random draw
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
      {entries.map(
        (e, i) =>
          (e.count > 0 || !!e.substitutes?.length || !!movingName) && (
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
                      {e.isSubs && readOnly ? " — playing order" : ""}
                    </T>
                    <T size={13} color={e.isSubs ? c.benchFg : c.muted}>
                      {e.substitutes
                        ? e.count + " starters · " + e.substitutes.length + (e.substitutes.length === 1 ? " sub" : " subs")
                        : e.count + (e.count === 1 ? " player" : " players")}
                      {e.captainName && " · Captain " + e.captainName}
                      {e.locked && " · Locked"}
                    </T>
                  </View>
                  {e.locked && <Lock size={16} color={c.muted} />}
                  {!readOnly && <ChevronRight size={20} color={c.muted} />}
                </Row>
                {readOnly && !e.isSubs ? (
                  <>
                    <PlayerGroup title="Starters" players={e.players ?? []} />
                    {!!e.substitutes?.length && (
                      <PlayerGroup title="Substitutes" players={e.substitutes} bench />
                    )}
                  </>
                ) : (
                  e.players?.map((p, j) => (
                    <Row key={p.id}>
                      <T size={13} color={c.muted}>{j + 1}.</T>
                      <T flex>{p.name}{p.captain ? " ©" : ""}</T>
                    </Row>
                  ))
                )}
              </Card>
            </Pressable>
          ),
      )}
    </Page>
  );
}

export function PlayerGroup({ title, players, bench = false }: {
  title: string;
  players: NonNullable<PresentationEntry["players"]>;
  bench?: boolean;
}) {
  const c = useTheme();
  const color = bench ? c.benchFg : c.starterFg;
  return (
    <View style={{
      backgroundColor: bench ? c.benchBg : c.starterBg,
      borderRadius: 12,
      padding: 12,
      gap: 6,
    }}>
      <T bold color={color}>{title} · {players.length}</T>
      {players.map((player, index) => (
        <Row key={player.id}>
          <T size={13} color={color}>{index + 1}.</T>
          <T flex color={color}>{player.name}{player.captain ? " ©" : ""}</T>
        </Row>
      ))}
    </View>
  );
}
