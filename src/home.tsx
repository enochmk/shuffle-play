import { Kit } from "./kit";
import { appName } from "./brand";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { View, Pressable } from "react-native";
import { useRouter } from "expo-router";
import {
  Shuffle,
  ClipboardList,
  Users,
  Plus,
  CheckCircle2,
  Circle,
  Pencil,
  Trash2,
  SlidersHorizontal,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { Page, T, Btn, Row, Field, Sheet, Card, useTheme, Toggle } from "./ui";
import { uid, useApp, confirmAction, notice } from "./state";
import { parse, plan, type Player } from "./draw";

function EmptyRoster() {
  return (
    <View style={{ alignItems: "center", gap: 8, paddingVertical: 12 }}>
      <View
        accessible={false}
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View style={{ marginRight: -22, transform: [{ rotate: "-24deg" }] }}>
          <Kit size={68} color="#62ccff" />
        </View>
        <View style={{ zIndex: 1, marginTop: -16 }}>
          <Kit size={88} color="#bdfa68" />
        </View>
        <View style={{ marginLeft: -22, transform: [{ rotate: "8deg" }] }}>
          <Kit size={68} color="#ff924d" />
        </View>
      </View>
      <T size={26} bold color="white">
        Who’s playing?
      </T>
    </View>
  );
}

const PlayerRow = memo(function PlayerRow({
  a,
  brand,
  muted,
  ink,
  onToggle,
  onEdit,
  onRemove,
}: {
  a: Player;
  brand: string;
  muted: string;
  ink: string;
  onToggle: (a: Player) => void;
  onEdit: (a: Player) => void;
  onRemove: (a: Player) => void;
}) {
  return (
    <Row>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: !a.out }}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: 44,
          justifyContent: "center",
          opacity: pressed ? 0.55 : 1,
        })}
        onPress={() => onToggle(a)}
      >
        <Row>
          {a.out ? <Circle color={muted} /> : <CheckCircle2 color={brand} />}
          <T flex bold color={a.out ? muted : ink}>
            {a.name}
          </T>
        </Row>
      </Pressable>
      <Btn
        quiet
        only
        label={"Edit " + a.name}
        icon={Pencil}
        onPress={() => onEdit(a)}
      />
      <Btn
        quiet
        danger
        only
        label={"Remove " + a.name}
        icon={Trash2}
        onPress={() => onRemove(a)}
      />
    </Row>
  );
});
export function Home() {
  const { data, patch, generate } = useApp(),
    { players, config } = data,
    c = useTheme(),
    router = useRouter();
  const [name, input] = useState(""),
    [sheet, open] = useState(""),
    [bulk, paste] = useState(""),
    [removeNumbering, setRemoveNumbering] = useState(false),
    [query, search] = useState(""),
    [edit, rename] = useState("");
  const n = players.filter((p) => !p.out).length,
    p = plan(n, config),
    names = parse(bulk, removeNumbering),
    entries = parse(name, false);
  const visiblePlayers = players.filter((a) =>
    a.name.toLowerCase().includes(query.toLowerCase()),
  );
  const missing = p.minimum - n;
  const attendance =
    n +
    " playing" +
    (players.length > n ? " · " + (players.length - n) + " absent" : "");
  const hint =
    missing > 0
      ? (players.length ? "Need " : "Add at least ") +
        missing +
        (players.length ? " more" : "") +
        (missing === 1 ? " player" : " players")
      : attendance;
  const setup =
    config.mode === "Both"
      ? config.count + " teams of " + config.size
      : config.mode === "Size"
        ? config.size + " per team"
        : config.count + " teams";
  const summary =
    p.error ||
    p.count +
      " teams of " +
      Array.from(new Set(p.sizes)).reverse().join("–") +
      (p.bench ? " · " + p.bench + " subs" : "");
  const playersRef = useRef(players);
  const configRef = useRef(config);
  useEffect(() => {
    playersRef.current = players;
    configRef.current = config;
  });
  const togglePlayer = useCallback(
    (a: Player) =>
      patch({
        players: playersRef.current.map((v) =>
          v === a ? { ...v, out: !v.out } : v,
        ),
      }),
    [patch],
  );
  const editPlayer = useCallback((a: Player) => {
    rename(a.name);
    open(a.id);
  }, []);
  const removePlayer = useCallback(
    (a: Player) =>
      patch({
        players: playersRef.current.filter((v) => v !== a),
        config: {
          ...configRef.current,
          rules: configRef.current.rules.filter(
            (r) => r.a !== a.id && r.b !== a.id,
          ),
        },
      }),
    [patch],
  );
  function add(list: string[], replace = false, id = "") {
    list = list.map((n) => n.replace(/\s+/g, " ").trim()).filter(Boolean);
    if (!list.length) return;
    const base = replace ? [] : players,
      seen = new Set(
        base.filter((a) => a.id !== id).map((a) => a.name.toLowerCase()),
      );
    const duplicate = list.some((a) => {
      let key = a.toLowerCase();
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    });
    const apply = () => {
      patch({
        players: id
          ? base.map((a) => (a.id === id ? { ...a, name: list[0] } : a))
          : [...base, ...list.map((name) => ({ id: uid(), name }))],
        ...(replace ? { config: { ...config, rules: [] } } : {}),
      });
      input("");
      paste("");
      search("");
      open("");
    };
    if (duplicate || (replace && players.length))
      confirmAction(
        [
          duplicate ? "Keep duplicate names as separate players?" : "",
          replace && players.length ? "Replace this roster?" : "",
        ].join(" "),
        apply,
      );
    else apply();
  }
  const close = () => open("");
  return (
    <Page
      title={appName}
      footer={
        <>
          <Row>
            <View style={{ flex: 1, gap: 4 }}>
              <T bold size={16}>
                {p.error ? setup : summary}
              </T>
              <T color={c.muted} size={13}>
                {hint}
              </T>
            </View>
            <Btn
              label="Modes"
              icon={SlidersHorizontal}
              onPress={() => router.push("/modes")}
            />
          </Row>
          <Btn
            label="Shuffle teams"
            icon={Shuffle}
            primary
            disabled={!!p.error}
            onPress={() => generate()}
          />
        </>
      }
    >
      <Card
        style={
          players.length
            ? undefined
            : {
                backgroundColor: "#073c31",
                borderWidth: 0,
                padding: 18,
                gap: 16,
              }
        }
      >
        {!players.length && <EmptyRoster />}
        {!!players.length && (
          <Row>
            <T bold flex size={16}>
              Add players
            </T>
            <T size={13} color={c.muted}>
              One per line
            </T>
          </Row>
        )}
        <Row>
          <Field
            placeholder="Enter player names"
            accessibilityHint="Use one line per player"
            autoCapitalize="words"
            autoCorrect={false}
            multiline
            style={{
              flex: 1,
              backgroundColor: c.card,
              maxHeight: 120,
              textAlignVertical: "center",
            }}
            value={name}
            onChangeText={input}
            submitBehavior="submit"
            onSubmitEditing={() => entries.length && add(entries)}
          />
          <Btn
            icon={Plus}
            primary={!!players.length}
            only
            label="Add player"
            disabled={!entries.length}
            onPress={() => add(entries)}
          />
        </Row>
        {entries.length > 1 && (
          <T size={13} bold color={players.length ? c.brand : "#bdfa68"}>
            {entries.length} players — tap + to add them all
          </T>
        )}
        <Row>
          <Btn
            flex
            icon={ClipboardList}
            label="Paste list"
            onPress={() => open("paste")}
          />
          <Btn
            flex
            icon={Users}
            label="Groups"
            onPress={() => router.navigate("/groups")}
          />
        </Row>
      </Card>
      {!!players.length && (
        <>
          <Row>
            <T size={20} bold flex>
              Players · {players.length}
            </T>
            <Btn
              label="Clear"
              icon={Trash2}
              danger
              quiet
              onPress={() =>
                confirmAction("Clear the roster?", () => {
                  patch({
                    players: [],
                    config: data.prefs.defaults,
                    title: "Matchday",
                    matchDate: "",
                  });
                  search("");
                })
              }
            />
          </Row>
          <Field
            placeholder="Search players"
            value={query}
            onChangeText={search}
          />
          <Card style={{ gap: 4, paddingVertical: 8 }}>
            {!visiblePlayers.length && (
              <T color={c.muted}>No matching players</T>
            )}
            {visiblePlayers.map((a) => (
              <PlayerRow
                key={a.id}
                a={a}
                brand={c.brand}
                muted={c.muted}
                ink={c.ink}
                onToggle={togglePlayer}
                onEdit={editPlayer}
                onRemove={removePlayer}
              />
            ))}
          </Card>
        </>
      )}
      {sheet === "paste" ? (
        <Sheet title="Paste players" close={close}>
          <Btn
            icon={ClipboardList}
            label="Read clipboard"
            onPress={() =>
              Clipboard.getStringAsync()
                .then(paste)
                .catch(() => notice("Paste directly into the field."))
            }
          />
          <Field
            placeholder="One name per line"
            multiline
            style={{ height: 140, textAlignVertical: "top" }}
            value={bulk}
            onChangeText={paste}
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
                // Rewrite the pasted text itself, not just the preview.
                if (v) paste(parse(bulk, true).join("\n"));
              }}
            />
          </Row>
          <Row>
            <Btn
              flex
              disabled={!names.length}
              label="Replace"
              onPress={() => add(names, true)}
            />
            <Btn
              flex
              primary
              disabled={!names.length}
              label="Append"
              onPress={() => add(names)}
            />
          </Row>
        </Sheet>
      ) : sheet ? (
        <Sheet title="Edit player" close={close}>
          <T bold>Player name</T>
          <Field placeholder="Player name" value={edit} onChangeText={rename} />
          <Btn
            primary
            label="Save"
            disabled={!edit.trim()}
            onPress={() => add([edit.trim()], false, sheet)}
          />
        </Sheet>
      ) : null}
    </Page>
  );
}
