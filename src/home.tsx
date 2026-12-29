import { Kit } from "./kit";
import { appName } from "./brand";
import { useEffect, useRef, useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import {
  Users,
  SlidersHorizontal,
  ArrowRight,
  RotateCcw,
} from "lucide-react-native";
import { ClearRosterSheet } from "./clearRoster";
import { Page, T, Btn, Row, Field, Card, useTheme, Toggle } from "./ui";
import { uid, useApp, confirmAction } from "./state";
import { isFinalized, parse, plan } from "./draw";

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

// Drop empty lines at the edges (common in pasted lists) so the names
// start at the top of the field with no blank padding.
function stripBlankEdges(text: string) {
  const lines = text.split("\n");
  let start = 0;
  while (start < lines.length && !lines[start].trim()) start++;
  let end = lines.length;
  while (end > start && !lines[end - 1].trim()) end--;
  return lines.slice(start, end).join("\n");
}

// Names in the field that are not already on the roster (matched by name,
// duplicates counted separately), so a synced roster list is not re-added.
function additionsOf(list: string[], roster: string[]) {
  const pool = [...roster],
    adds: string[] = [];
  for (const nm of list) {
    const i = pool.indexOf(nm);
    if (i >= 0) pool.splice(i, 1);
    else adds.push(nm);
  }
  return adds;
}

function SetupRow({
  label,
  value,
  muted,
}: {
  label: string;
  value: string;
  muted: string;
}) {
  return (
    <Row>
      <T flex color={muted}>
        {label}
      </T>
      <T bold>{value}</T>
    </Row>
  );
}

export function Home() {
  const { data, patch } = useApp(),
    { players, config } = data,
    c = useTheme(),
    router = useRouter();
  const [name, input] = useState(() =>
      players.map((player) => player.name).join("\n"),
    ),
    [textH, setTextH] = useState(0),
    [clearing, setClearing] = useState(false),
    [removeNumbering, setRemoveNumbering] = useState(false);
  // Auto-grow to show every line (web needs an explicit height).
  const lines = name ? name.split("\n").length : 1,
    fieldH = Math.max(72, textH, lines * 24 + 44);
  const n = players.filter((player) => !player.out).length,
    additions = additionsOf(
      parse(name, removeNumbering),
      players.map((player) => player.name),
    ),
    available = n + additions.length,
    p = plan(available, config);
  // Next is enabled once the roster plus any newly typed names fit the setup.
  const canNext = !p.error && available > 0;
  // Home stays mounted under the roster in the stack, so mirror roster
  // changes into the field instead of leaving it empty or stale: a group
  // load or roster edit shows here, and a clear empties it.
  const prevPlayers = useRef(players);
  useEffect(() => {
    if (prevPlayers.current !== players) {
      prevPlayers.current = players;
      input(players.map((player) => player.name).join("\n"));
      setTextH(0);
    }
  }, [players]);
  const sizes = [...new Set(p.sizes)].reverse().join("–");
  const draft = data.current && !isFinalized(data.current) ? data.current : null;

  function next() {
    const list = additions;
    if (!list.length) {
      router.push("/roster");
      return;
    }
    const seen = new Set(players.map((a) => a.name.toLowerCase()));
    const duplicate = list.some((a) => {
      const key = a.toLowerCase();
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    });
    const apply = () => {
      // The sync effect puts the full roster back into the field.
      patch({
        players: [...players, ...list.map((name) => ({ id: uid(), name }))],
      });
      router.push("/roster");
    };
    if (duplicate)
      confirmAction("Keep duplicate names as separate players?", apply);
    else apply();
  }

  return (
    <Page
      title={appName}
      footer={
        !!players.length ? (
          <Btn
            flex
            label="Reset"
            icon={RotateCcw}
            danger
            quiet
            onPress={() => setClearing(true)}
          />
        ) : undefined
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
        <Field
          placeholder="Enter player names"
          accessibilityHint="Use one line per player. Names can be pasted directly."
          autoCapitalize="words"
          autoCorrect={false}
          multiline
          style={{
            backgroundColor: c.card,
            height: fieldH,
            padding: 18,
            textAlignVertical: "top",
          }}
          value={name}
          onChangeText={(text) =>
            input(text.replace(/^(?:[ \t]*\n)+/, ""))
          }
          onBlur={() => input(stripBlankEdges(name))}
          onContentSizeChange={(e) =>
            setTextH(e.nativeEvent.contentSize.height)
          }
        />
        <Row>
          <T flex bold color={players.length ? undefined : "white"}>
            Remove numbering
          </T>
          <Toggle
            accessibilityLabel="Remove numbering"
            value={removeNumbering}
            onValueChange={setRemoveNumbering}
          />
        </Row>
        {!!additions.length && (
          <T size={13} bold color={players.length ? c.brand : "#bdfa68"}>
            {additions.length} new{" "}
            {additions.length === 1 ? "player" : "players"} detected
          </T>
        )}
        <Row>
          <Btn
            flex
            primary
            icon={ArrowRight}
            label="Next"
            disabled={!canNext}
            onPress={next}
          />
          <Btn
            icon={Users}
            label="Groups"
            onPress={() => router.navigate("/groups")}
          />
        </Row>
        {!canNext && !!additions.length && (
          <T size={13} color={players.length ? c.muted : "#bdfa68"}>
            {p.minimum > available
              ? "Add " +
                (p.minimum - available) +
                " more " +
                (p.minimum - available === 1 ? "player" : "players") +
                " for " +
                config.count +
                " teams of " +
                config.size
              : p.error}
          </T>
        )}
      </Card>

      {!!draft && (
        <Card
          style={{
            backgroundColor: c.starterBg,
            borderColor: c.starterBorder,
          }}
        >
          <T bold color={c.starterFg}>
            Unfinished draw
          </T>
          <Btn
            flex
            primary
            icon={ArrowRight}
            label={
              draft.stage === "substitutes"
                ? "Continue to substitutes"
                : "Continue draw"
            }
            onPress={() =>
              router.push(draft.stage === "substitutes" ? "/substitutes" : "/starters")
            }
          />
        </Card>
      )}

      {!!(players.length || additions.length) && (
        <>
          <Card style={{ gap: 10 }}>
            <Row>
              <T bold size={18} flex>
                Team setup
              </T>
              <Btn
                label="Modes"
                icon={SlidersHorizontal}
                onPress={() => router.push("/modes")}
              />
            </Row>
            <SetupRow
              label="Team generation"
              muted={c.muted}
              value={data.prefs.quick ? "Quick Mode" : "Advanced"}
            />
            <SetupRow
              label="Teams"
              muted={c.muted}
              value={String(p.count || config.count)}
            />
            <SetupRow
              label="Players per team"
              muted={c.muted}
              value={p.sizes.length ? sizes : String(config.size)}
            />
            <SetupRow
              label="Extra players"
              muted={c.muted}
              value={
                config.bench
                  ? "Bench · " + p.bench + " substitutes"
                  : "Distribute"
              }
            />
            <SetupRow label="Team names" muted={c.muted} value={config.naming} />
          </Card>

          <Card style={{ gap: 6 }}>
            <T bold size={17}>
              {available} {available === 1 ? "player" : "players"} available
            </T>
            {p.error ? (
              <>
                <T bold color={c.benchFg}>
                  {p.error}
                </T>
                {p.minimum > available && (
                  <T color={c.muted}>
                    {p.minimum - available} more{" "}
                    {p.minimum - available === 1 ? "player" : "players"} needed for{" "}
                    {config.count} teams of {config.size}
                  </T>
                )}
              </>
            ) : (
              <T color={c.muted}>
                {p.count} teams × {sizes} · {available - p.bench} starters
                {p.bench ? " · " + p.bench + " substitutes" : ""}
              </T>
            )}
          </Card>

        </>
      )}
      {clearing && <ClearRosterSheet close={() => setClearing(false)} />}
    </Page>
  );
}
