import { Kit } from "./kit";
import { appName } from "./brand";
import { ModesScreen } from "./modes";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import { View, Pressable, Switch } from "react-native";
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
import {
  Page,
  T,
  Btn,
  Row,
  Field,
  Sheet,
  Card,
  useTheme,
} from "./ui";
import { uid, useApp, confirmAction, notice } from "./state";
import { parse, plan, type Player } from "./draw";
const sample =
  "Enoch Michael Samuel David Joseph Daniel Richard Emmanuel Kwame Kofi Kojo Yaw James Isaac Paul Francis Collins George Peter Eric Charles Bernard Henry Robert Prince Kelvin Derrick Albert Gabriel Frank Andrew Stephen".split(
    " ",
  );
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
          {a.out ? (
            <Circle color={muted} />
          ) : (
            <CheckCircle2 color={brand} />
          )}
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
    quick = data.prefs.quick,
    names = parse(bulk, removeNumbering),
    entries = parse(name, false);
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
    list = list
      .map((n) => n.replace(/\s+/g, " ").trim())
      .filter(Boolean);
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
  if (sheet === "setup")
    return (
      <ModesScreen
        config={config}
        set={(config) => patch({ config })}
        quick={quick}
        onQuick={(v) => patch({ prefs: { ...data.prefs, quick: v } })}
        title={data.title}
        onTitle={(title) => patch({ title })}
        matchDate={data.matchDate}
        onMatchDate={(matchDate) => patch({ matchDate })}
        available={n}
        onDone={close}
      />
    );
  return (
    <Page
      title={appName}
      right={
        <Btn
          label="Modes"
          only
          icon={SlidersHorizontal}
          onPress={() => open("setup")}
        />
      }
      footer={
        <>
          <Row>
            <T bold flex>
              {summary}
            </T>
            <Btn
              label="Modes"
              icon={SlidersHorizontal}
              quiet
              onPress={() => open("setup")}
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
        style={{
          backgroundColor: "#073c31",
          borderWidth: 0,
          padding: 20,
          overflow: "hidden",
        }}
      >
        <View
          pointerEvents="none"
          style={{ position: "absolute", right: 8, top: 1 }}
        >
          <Kit size={79} color="#a2e841" />
        </View>
        <T size={12} bold color="#c1fa61">
          MATCHDAY / {String(n).padStart(2, "0")} IN
        </T>
        <View style={{ marginRight: 60 }}>
          <T size={26} color="white" bold>
            {n ? "Squad roll call" : "Who’s playing?"}
          </T>
        </View>
        <Row>
          <Field
            placeholder="Player name — one per line for several"
            placeholderTextColor="#586962"
            autoCapitalize="words"
            autoCorrect={false}
            multiline
            style={{
              flex: 1,
              color: "#112922",
              backgroundColor: "white",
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
            only
            label="Add player"
            disabled={!entries.length}
            onPress={() => add(entries)}
          />
        </Row>
        {entries.length > 1 && (
          <T size={12} bold color="#c1fa61">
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
      <Row>
        <T size={20} bold flex>
          Players · {players.length}
        </T>
        {!!players.length && (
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
        )}
      </Row>
      {!players.length ? (
        <Card>
          <T bold size={18}>
            Try a practice draw
          </T>
          <T color={c.muted}>
            Use 32 sample players to make four teams of eight.
          </T>
          <Btn label="Load 32 players" onPress={() => add(sample)} />
        </Card>
      ) : (
        <>
          <Field
            placeholder="Search players"
            value={query}
            onChangeText={search}
          />
          <Card>
            {players
              .filter((a) => a.name.toLowerCase().includes(query.toLowerCase()))
              .map((a) => (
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
            <T flex>Remove numbering</T>
            <Switch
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
