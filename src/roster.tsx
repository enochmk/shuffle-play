import { memo, useCallback, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  Pencil,
  Shuffle,
  SlidersHorizontal,
  Trash2,
} from "lucide-react-native";
import { Page, T, Btn, Row, Field, Sheet, Card, useTheme } from "./ui";
import { useApp } from "./state";
import { allocation, type Player } from "./draw";
import { ClearRosterSheet } from "./clearRoster";

const RowPlayer = memo(function RowPlayer({
  a,
  rank,
  muted,
  fg,
  onToggle,
  onEdit,
  onRemove,
}: {
  a: Player;
  rank: string;
  muted: string;
  fg: string;
  onToggle: (a: Player) => void;
  onEdit: (a: Player) => void;
  onRemove: (a: Player) => void;
}) {
  return (
    <Row>
      <T size={12} color={muted}>
        {rank}
      </T>
      <Btn
        quiet
        only
        label={(a.out ? "Mark " : "Mark ") + a.name + (a.out ? " present" : " absent")}
        icon={a.out ? Circle : CheckCircle2}
        onPress={() => onToggle(a)}
      />
      <View style={{ flex: 1 }}>
        <T bold color={a.out ? muted : fg}>
          {a.name}
        </T>
      </View>
      <Btn quiet only label={"Edit " + a.name} icon={Pencil} onPress={() => onEdit(a)} />
      <Btn
        quiet
        only
        danger
        label={"Remove " + a.name}
        icon={Trash2}
        onPress={() => onRemove(a)}
      />
    </Row>
  );
});

function Section({
  title,
  count,
  bg,
  border,
  fg,
  children,
}: {
  title: string;
  count: number;
  bg: string;
  border: string;
  fg: string;
  children: React.ReactNode;
}) {
  return (
    <Card style={{ backgroundColor: bg, borderColor: border, gap: 6 }}>
      <Row>
        <View
          style={{
            width: 10,
            height: 10,
            borderRadius: 5,
            backgroundColor: fg,
          }}
        />
        <T bold flex color={fg}>
          {title}
        </T>
        <T bold color={fg}>
          {count}
        </T>
      </Row>
      {children}
    </Card>
  );
}

export function RosterScreen() {
  const { data, patch, generate } = useApp(),
    { players, config } = data,
    c = useTheme(),
    router = useRouter();
  const [query, search] = useState(""),
    [clearing, setClearing] = useState(false),
    [edit, rename] = useState<Player | null>(null),
    [editName, setEditName] = useState("");
  const a = allocation(players, config),
    p = a.plan;
  const match = (player: Player) =>
    player.name.toLowerCase().includes(query.toLowerCase());
  const pad = (n: number) => String(n).padStart(2, "0");

  const toggle = useCallback(
    (player: Player) =>
      patch({
        players: players.map((x) => (x.id === player.id ? { ...x, out: !x.out } : x)),
      }),
    [patch, players],
  );
  const remove = useCallback(
    (player: Player) =>
      patch({
        players: players.filter((x) => x.id !== player.id),
        config: {
          ...config,
          rules: config.rules.filter((r) => r.a !== player.id && r.b !== player.id),
        },
      }),
    [config, patch, players],
  );
  const eligibleVisible = [
    ...a.starters.map((player, i) => ({ player, rank: pad(i + 1), kind: "s" as const })),
    ...a.substitutes.map((player, i) => ({
      player,
      rank: pad(a.starters.length + i + 1),
      kind: "b" as const,
    })),
  ].filter((x) => match(x.player));
  const startersVisible = eligibleVisible.filter((x) => x.kind === "s");
  const subsVisible = eligibleVisible.filter((x) => x.kind === "b");
  const absentVisible = a.absent.filter(match);

  return (
    <Page
      title="Player roster"
      footer={
        <Row>
          <Btn flex label="Clear roster" danger icon={Trash2} onPress={() => setClearing(true)} />
          <Btn
            primary
            flex
            icon={Shuffle}
            label={a.substitutes.length ? "Shuffle starters" : "Shuffle teams"}
            disabled={!!p.error || !players.length}
            onPress={() => {
              if (generate() !== false) router.navigate("/starters");
            }}
          />
        </Row>
      }
      left={
        <Btn
          quiet
          only
          icon={ArrowLeft}
          label="Back to home"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/")
          }
        />
      }
    >
      <T color={c.muted}>
        {players.length} players · {p.count || config.count} teams
        {p.error ? "" : " of " + [...new Set(p.sizes)].reverse().join("–")}
        {" · "}
        {a.starters.length} starting · {a.substitutes.length} {a.substitutes.length === 1 ? "substitute" : "substitutes"}
      </T>
      {!!p.error && (
        <T bold color={c.benchFg}>
          {p.error}
        </T>
      )}
      {a.protectedConflict && (
        <T bold color={c.benchFg}>
          A locked or paired player is beyond the starting places. Move them
          earlier in the list or remove the lock or rule.
        </T>
      )}
      <Row>
        <Field
          style={{ flex: 1 }}
          placeholder="Search players"
          value={query}
          onChangeText={search}
        />
        <Btn
          label="Modes"
          icon={SlidersHorizontal}
          onPress={() => router.push("/modes")}
        />
      </Row>

      <Section
        title="Starting players"
        count={a.starters.length}
        bg={c.starterBg}
        border={c.starterBorder}
        fg={c.starterFg}
      >
        {startersVisible.map((x) => (
          <RowPlayer
            key={x.player.id}
            a={x.player}
            rank={x.rank}
            muted={c.muted}
            fg={c.ink}
            onToggle={toggle}
            onEdit={(player) => {
              rename(player);
              setEditName(player.name);
            }}
            onRemove={remove}
          />
        ))}
        {!startersVisible.length && <T color={c.muted}>No starting players</T>}
      </Section>

      {!!config.bench && (
        <Section
          title="Substitutes"
          count={a.substitutes.length}
          bg={c.benchBg}
          border={c.benchBorder}
          fg={c.benchFg}
        >
          {subsVisible.map((x) => (
            <RowPlayer
              key={x.player.id}
              a={x.player}
              rank={x.rank}
              muted={c.muted}
              fg={c.ink}
              onToggle={toggle}
              onEdit={(player) => {
                rename(player);
                setEditName(player.name);
              }}
              onRemove={remove}
            />
          ))}
          {!subsVisible.length && <T color={c.benchFg}>No substitutes</T>}
        </Section>
      )}

      {!!a.absent.length && (
        <Section
          title="Absent"
          count={a.absent.length}
          bg={c.card}
          border={c.line}
          fg={c.muted}
        >
          {absentVisible.map((player) => (
            <RowPlayer
              key={player.id}
              a={player}
              rank="—"
              muted={c.muted}
              fg={c.muted}
              onToggle={toggle}
              onEdit={(p2) => {
                rename(p2);
                setEditName(p2.name);
              }}
              onRemove={remove}
            />
          ))}
        </Section>
      )}
      {!!p.error && (
        <T color={c.muted}>
          Generation is unavailable until the team setup fits the players
          present.
        </T>
      )}

      {edit && (
        <Sheet title="Edit player" close={() => rename(null)}>
          <Field placeholder="Player name" value={editName} onChangeText={setEditName} />
          <Btn
            primary
            label="Save"
            disabled={!editName.trim()}
            onPress={() => {
              patch({
                players: players.map((x) =>
                  x.id === edit.id ? { ...x, name: editName.trim() } : x,
                ),
              });
              rename(null);
            }}
          />
        </Sheet>
      )}
      {clearing && (
        <ClearRosterSheet
          close={() => setClearing(false)}
          onCleared={() => {
            search("");
            if (router.canGoBack()) router.back();
            else router.replace("/");
          }}
        />
      )}
    </Page>
  );
}
