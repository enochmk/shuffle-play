import { Pressable, View } from "react-native";
import { ChevronRight, Lock } from "lucide-react-native";
import { Card, T, Row, useTheme } from "./ui";
import { Kit } from "./kit";
import type { PresentationEntry } from "./presentation";

export function PlayerGroup({ title, players, bench = false }: {
  title: string;
  players: NonNullable<PresentationEntry["players"]>;
  bench?: boolean;
}) {
  const c = useTheme();
  const color = bench ? c.benchFg : c.starterFg;
  return (
    <View style={{
      borderTopColor: c.line,
      borderTopWidth: 1,
      paddingTop: 12,
      gap: 6,
    }}>
      <Row><T flex bold color={color}>{title}</T><T bold color={color}>{players.length}</T></Row>
      {players.map((player, index) => (
        <Row key={player.id}>
          <T size={13} color={color}>{index + 1}.</T>
          <T flex>{player.name}{player.captain ? " (C)" : ""}</T>
        </Row>
      ))}
    </View>
  );
}

export function TeamEntryCard({ entry, readOnly, moving, onOpen }: {
  entry: PresentationEntry;
  readOnly: boolean;
  moving: boolean;
  onOpen: () => void;
}) {
  const c = useTheme();
  const e = entry;
  if (!(e.count > 0 || !!e.substitutes?.length || moving)) return null;
  return (
    <Pressable
      accessibilityRole={readOnly ? undefined : "button"}
      accessibilityLabel={readOnly ? undefined : "View " + e.name}
      disabled={readOnly}
      onPress={onOpen}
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
            <T bold size={19} color={e.isSubs ? c.benchFg : undefined}>
              {e.name}
              {e.isSubs && readOnly ? " (playing order)" : ""}
            </T>
            <T size={13} color={e.isSubs ? c.benchFg : c.muted}>
              {e.substitutes
                ? e.count + " starters, " + e.substitutes.length + (e.substitutes.length === 1 ? " sub" : " subs")
                : e.count + (e.count === 1 ? " player" : " players")}
              {e.captainName && "\nCaptain " + e.captainName}
              {e.locked && " (locked)"}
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
              <T flex>{p.name}{p.captain ? " (C)" : ""}</T>
            </Row>
          ))
        )}
      </Card>
    </Pressable>
  );
}

