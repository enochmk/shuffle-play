import { Kit } from "./kit";
import { Calendar } from "./calendar";
import { appName } from "./brand";
import { Rules } from "./rules";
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
  Step,
  Choices,
} from "./ui";
import { uid, useApp, confirmAction, notice } from "./state";
import { parse, plan, type Config, type Player } from "./draw";
const sample =
  "Enoch Michael Samuel David Joseph Daniel Richard Emmanuel Kwame Kofi Kojo Yaw James Isaac Paul Francis Collins George Peter Eric Charles Bernard Henry Robert Prince Kelvin Derrick Albert Gabriel Frank Andrew Stephen".split(
    " ",
  );
export function Setup({
  config,
  set,
}: {
  config: Config;
  set: (c: Config) => void;
}) {
  return (
    <>
      <Choices
        items={["Teams", "Size", "Both"]}
        value={config.mode}
        set={(mode) => set({ ...config, mode })}
      />
      {config.mode !== "Size" && (
        <Step
          title="Number of teams"
          min={2}
          n={config.count}
          set={(count) => set({ ...config, count })}
        />
      )}
      {config.mode !== "Teams" && (
        <Step
          title="Players per team"
          n={config.size}
          set={(size) => set({ ...config, size })}
        />
      )}
      <T bold>Extra players</T>
      <Choices
        items={["Distribute", "Bench"]}
        value={config.bench ? "Bench" : "Distribute"}
        set={(v) => set({ ...config, bench: v === "Bench" })}
      />
      <T bold>Team names</T>
      <Choices
        items={["Colours", "Letters", "Numbers", "Animals"]}
        value={config.naming}
        set={(naming) => set({ ...config, naming })}
      />
    </>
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
    names = parse(bulk, removeNumbering);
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
      right={
        <Btn
          label="Team setup"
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
            <Btn label="Setup" quiet onPress={() => open("setup")} />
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
      <Card>
        <Row>
          <T bold size={18} flex>
            Quick Mode
          </T>
          <Switch
            accessibilityLabel="Quick Mode"
            value={quick}
            onValueChange={(v) =>
              patch({ prefs: { ...data.prefs, quick: v } })
            }
          />
        </Row>
        <T color={c.muted}>
          {quick
            ? "Simple random teams. Add players, set teams and size, shuffle and share — no profiles or confirmation needed."
            : "Advanced features are available in Team setup. Your settings are restored as they were."}
        </T>
      </Card>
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
            placeholder="Player name"
            placeholderTextColor="#586962"
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="next"
            style={{ flex: 1, color: "#112922", backgroundColor: "white" }}
            value={name}
            onChangeText={input}
            submitBehavior="submit"
            onSubmitEditing={() => name.trim() && add([name.trim()])}
          />
          <Btn
            icon={Plus}
            only
            label="Add player"
            disabled={!name.trim()}
            onPress={() => add([name.trim()])}
          />
        </Row>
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
      {sheet === "setup" || sheet === "rules" ? (
        <Sheet
          close={close}
          title={sheet === "rules" ? "Player rules" : "Team setup"}
        >
          {sheet === "rules" ? (
            <Rules />
          ) : (
            <>
              {!quick && (
                <>
                  <Field
                    placeholder="Event name"
                    value={data.title}
                    onChangeText={(title) => patch({ title })}
                  />
                  <Calendar
                    value={data.matchDate}
                    set={(matchDate) => patch({ matchDate })}
                  />
                </>
              )}
              <Setup config={config} set={(config) => patch({ config })} />
              {!quick && (
                <Btn
                  label="Balancing, captains and rules"
                  onPress={() => open("rules")}
                />
              )}
              <T>
                {n} available ·{" "}
                {config.mode === "Both" ? p.count * p.size : n - p.bench}{" "}
                places ·{" "}
                {config.mode === "Both" ? Math.max(0, p.extra) : p.bench}{" "}
                remaining
              </T>
              <T bold>{summary}</T>
              <Btn primary label="Done" onPress={close} />
            </>
          )}
        </Sheet>
      ) : sheet === "paste" ? (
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
              onValueChange={setRemoveNumbering}
            />
          </Row>
          <T bold>{names.length} players</T>
          <T>{names.join(" · ")}</T>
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
