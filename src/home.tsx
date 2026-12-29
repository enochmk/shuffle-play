import { Kit } from "./kit";
import { appName } from "./brand";
import { useEffect, useRef, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { Users, ArrowRight, RotateCcw } from "lucide-react-native";
import { ClearRosterSheet } from "./clearRoster";
import { Page, T, Btn, Row, Field, Card, useTheme, Toggle } from "./ui";
import { uid, useApp, confirmAction } from "./state";
import { cleanEntries, editEntries, entries, isFinalized } from "./draw";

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

export function Home() {
  const { data, patch } = useApp(),
    { players, config } = data,
    c = useTheme(),
    router = useRouter();
  const [rows, setRows] = useState(() => entries(players)),
    [textH, setTextH] = useState(0),
    [clearing, setClearing] = useState(false),
    [removeNumbering, setRemoveNumbering] = useState(false);
  const name = rows
    .filter((row) => row.text || !row.raw)
    .map((row) => row.text)
    .join("\n");
  const { fontScale } = useWindowDimensions();
  const lines = name.split("\n");
  const gutter = 26 + (String(lines.length).length + 1) * 10 * fontScale;
  const typography = {
    fontSize: 16,
    lineHeight: 26,
    includeFontPadding: false,
  };
  let number = 0;
  const list = cleanEntries(rows, removeNumbering).filter((row) => row.text);
  const prevPlayers = useRef(players);
  useEffect(() => {
    const before = prevPlayers.current;
    if (before === players) return;
    prevPlayers.current = players;
    // A group may be appended while Home still has unsaved lines.
    const appended =
      players.length > before.length &&
      before.every((player, i) => player === players[i]);
    setRows((current) => {
      if (appended) {
        return cleanEntries(
          [...current, ...entries(players.slice(before.length))],
          removeNumbering,
        );
      }
      const byId = new Map(current.map((row) => [row.player?.id, row]));
      return entries(players).map((row) => {
        const old = byId.get(row.player?.id);
        return old && old.text === row.text
          ? { ...old, player: row.player }
          : row;
      });
    });
    setTextH(0);
  }, [players, removeNumbering]);
  const draft =
    data.current && !isFinalized(data.current) ? data.current : null;

  function next() {
    const seen = new Set<string>();
    const duplicate = list.some(({ text, player }) => {
      const key = text.toLowerCase();
      const repeated = seen.has(key);
      seen.add(key);
      return repeated && !player;
    });
    const apply = () => {
      const nextRows = list.map((row) => ({
        ...row,
        player: { ...(row.player ?? { id: uid() }), name: row.text },
      }));
      const roster = nextRows.map((row) => row.player);
      if (
        players.length !== roster.length ||
        roster.some(
          (p, i) => p.id !== players[i].id || p.name !== players[i].name,
        )
      ) {
        const ids = new Set(roster.map((p) => p.id));
        prevPlayers.current = roster;
        setRows(nextRows);
        patch({
          players: roster,
          config: {
            ...config,
            rules: config.rules.filter((r) => ids.has(r.a) && ids.has(r.b)),
          },
        });
      }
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
        <View style={{ minHeight: Math.max(72, textH) }}>
          <Field
            placeholder="Enter player names"
            accessibilityHint="Use one line per player. Names can be pasted directly."
            autoCapitalize="words"
            autoCorrect={false}
            multiline
            scrollEnabled={false}
            style={{
              backgroundColor: c.card,
              position: "absolute",
              inset: 0,
              ...typography,
              paddingHorizontal: 16,
              paddingLeft: gutter,
              paddingVertical: 16,
              textAlignVertical: "top",
            }}
            value={name}
            onChangeText={(text) =>
              setRows((old) => editEntries(old, text, removeNumbering))
            }
            onBlur={() => setRows((old) => cleanEntries(old, removeNumbering))}
            onContentSizeChange={(e) =>
              setTextH(e.nativeEvent.contentSize.height)
            }
          />
          {/* Mirror line wrapping so a long name takes only one number. */}
          <View
            pointerEvents="none"
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            style={{
              paddingVertical: 17,
              paddingRight: 17,
              paddingLeft: gutter + 1,
            }}
          >
            {lines.map((line, index) => (
              <View key={index}>
                <Text selectable={false} style={[typography, { opacity: 0 }]}>
                  {line || " "}
                </Text>
                {!!line.trim() && (
                  <Text
                    style={{
                      position: "absolute",
                      left: -gutter + 6,
                      width: gutter - 18,
                      textAlign: "right",
                      color: c.muted,
                      fontVariant: ["tabular-nums"],
                      fontSize: 14,
                      lineHeight: 26,
                      includeFontPadding: false,
                    }}
                  >
                    {"#" + ++number}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>
        <Row>
          <T flex bold color={players.length ? undefined : "white"}>
            Remove numbering
          </T>
          <Toggle
            accessibilityLabel="Remove numbering"
            value={removeNumbering}
            onValueChange={(value) => {
              setRemoveNumbering(value);
              setRows((old) => cleanEntries(old, value));
            }}
          />
        </Row>
        <Row>
          <Btn
            flex
            primary
            icon={ArrowRight}
            label="Next"
            disabled={!list.length}
            onPress={next}
          />
          <Btn
            icon={Users}
            label="Groups"
            onPress={() => router.navigate("/groups")}
          />
        </Row>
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
              router.push(
                draft.stage === "substitutes" ? "/substitutes" : "/starters",
              )
            }
          />
        </Card>
      )}

      {clearing && <ClearRosterSheet close={() => setClearing(false)} />}
    </Page>
  );
}
