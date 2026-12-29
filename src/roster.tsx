import { memo, useCallback, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  CheckCircle2,
  Circle,
  ClipboardList,
  Pencil,
  Plus,
  Shuffle,
  SlidersHorizontal,
  Trash2,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { Page, T, Btn, Row, Field, Sheet, Card, useTheme, Toggle } from "./ui";
import { uid, useApp, confirmAction, notice } from "./state";
import { allocation, parse, type Player } from "./draw";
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
    [adding, setAdding] = useState(false),
    [clearing, setClearing] = useState(false),
    [bulk, paste] = useState(""),
    [removeNumbering, setRemoveNumbering] = useState(false),
    [edit, rename] = useState<Player | null>(null),
    [editName, setEditName] = useState("");
  const a = allocation(players, config),
    p = a.plan;
  const names = parse(bulk, removeNumbering);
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
  function addPlayers(list: string[]) {
    const cleaned = list.map((n) => n.replace(/\s+/g, " ").trim()).filter(Boolean);
    if (!cleaned.length) return;
    const seen = new Set(players.map((x) => x.name.toLowerCase()));
    const duplicate = cleaned.some((n) => {
      const key = n.toLowerCase();
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    });
    const apply = () => {
      patch({
        players: [...players, ...cleaned.map((name) => ({ id: uid(), name }))],
      });
      paste("");
      setAdding(false);
      search("");
    };
    if (duplicate)
      confirmAction("Keep duplicate names as separate players?", apply);
    else apply();
  }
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
      right={
        <Btn
          label="Modes"
          icon={SlidersHorizontal}
          onPress={() => router.push("/modes")}
        />
      }
    >
      <T color={c.muted}>
        {players.length} players · {p.count || config.count} teams
        {p.error ? "" : " of " + [...new Set(p.sizes)].reverse().join("–")}
        {" · "}
        {a.starters.length} starting · {a.substitutes.length} substitutes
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
          primary
          only
          icon={Plus}
          label="Add players"
          onPress={() => setAdding(true)}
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

      <Row>
        <Btn flex label="Clear roster" danger quiet icon={Trash2} onPress={() => setClearing(true)} />
      </Row>
      <Btn
        primary
        flex
        icon={Shuffle}
        label={a.substitutes.length ? "Shuffle starters" : "Shuffle teams"}
        disabled={!!p.error || !players.length}
        onPress={() => {
          if (generate() !== false) router.push("/starters");
        }}
      />
      {!!p.error && (
        <T color={c.muted}>
          Generation is unavailable until the team setup fits the players
          present.
        </T>
      )}

      {adding && (
        <Sheet title="Add players" close={() => setAdding(false)}>
          <Field
            placeholder="Enter player names — one per line"
            accessibilityLabel="Enter player names"
            autoCapitalize="words"
            autoCorrect={false}
            multiline
            style={{ height: 140, textAlignVertical: "top" }}
            value={bulk}
            onChangeText={paste}
          />
          <Btn
            icon={ClipboardList}
            label="Read clipboard"
            onPress={() =>
              Clipboard.getStringAsync()
                .then(paste)
                .catch(() => notice("Paste directly into the field."))
            }
          />
          <Row>
            <T flex bold>
              Remove numbering
            </T>
            <Toggle
              accessibilityLabel="Remove numbering"
              value={removeNumbering}
              onValueChange={(v) => {
                setRemoveNumbering(v);
                if (v) paste(parse(bulk, true).join("\n"));
              }}
            />
          </Row>
          <T bold color={c.brand}>
            {names.length} {names.length === 1 ? "player" : "players"} detected
          </T>
          <Row>
            <Btn flex label="Cancel" onPress={() => setAdding(false)} />
            <Btn
              flex
              primary
              label="Add players"
              disabled={!names.length}
              onPress={() => addPlayers(names)}
            />
          </Row>
        </Sheet>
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
