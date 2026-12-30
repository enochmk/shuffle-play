import { pitch } from "./theme";
import { Kit } from "./kit";
import { appName } from "./brand";
import { useEffect, useRef, useState } from "react";
import { Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { CircleHelp, Users, ArrowRight, RotateCcw } from "lucide-react-native";
import { ClearRosterSheet } from "./clearRoster";
import { Page, T, Btn, Row, Field, Card, useTheme, Sheet, Toggle } from "./ui";
import { uid, useApp, confirmAction } from "./state";
import { cleanEntries, editEntries, entries, isFinalized } from "./draw";

function EmptyRoster() {
  const c = useTheme();
  return (
    <View style={{ paddingVertical: 8 }}>
      <Row>
        <View style={{ flex: 1, gap: 4 }}>
          <T bold size={25}>
            Who’s playing?
          </T>
          <T size={14} color={c.muted}>
            Type or paste one name per line
          </T>
        </View>
        <View
          aria-hidden
          style={{ flexDirection: "row", alignItems: "center" }}
        >
          <View style={{ marginRight: -18, transform: [{ rotate: "-20deg" }] }}>
            <Kit size={50} color={pitch.sky} />
          </View>
          <View style={{ zIndex: 1, marginTop: -8 }}>
            <Kit size={62} color={pitch.lime} />
          </View>
          <View style={{ marginLeft: -18, transform: [{ rotate: "20deg" }] }}>
            <Kit size={50} color={pitch.orange} />
          </View>
        </View>
      </Row>
    </View>
  );
}

const guide = [
  [
    "Add players",
    "Paste one name per line or choose a saved group. Use Remove numbering for numbered lists.",
  ],
  [
    "Check the roster",
    "Tap Next, then uncheck anyone sitting out. Return Home to add names.",
  ],
  [
    "Set up teams",
    "In Modes, choose team sizes. Bench keeps extra players as substitutes. Distribute fits everyone into teams.",
  ],
  [
    "Shuffle and share",
    "Make swaps before tapping Next. If there are substitutes, review them and tap Accept. Share teams or start fixtures. Done saves the draw.",
  ],
];

function HomeHelp({ close }: { close: () => void }) {
  const c = useTheme();
  return (
    <Sheet title="How to use ShufflePlay" close={close}>
      {guide.map(([title, body], index) => (
        <View key={title} style={{ flexDirection: "row", gap: 12 }}>
          <View
            style={{
              backgroundColor: c.soft,
              minWidth: 32,
              minHeight: 32,
              borderRadius: 16,
              alignItems: "center",
              justifyContent: "center",
              alignSelf: "flex-start",
            }}
          >
            <T bold color={c.brand}>
              {index + 1}
            </T>
          </View>
          <View style={{ flex: 1, gap: 4 }}>
            <T bold size={17}>
              {title}
            </T>
            <T color={c.muted}>{body}</T>
          </View>
        </View>
      ))}
    </Sheet>
  );
}

export function Home() {
  const { data, patch } = useApp(),
    { players, config } = data,
    c = useTheme(),
    router = useRouter();
  const [rows, setRows] = useState(() => entries(players)),
    [textH, setTextH] = useState(0),
    [help, setHelp] = useState(false),
    [clearing, setClearing] = useState(false),
    [removeNumbering, setRemoveNumbering] = useState(false);
  const name = rows
    .filter((row) => row.text || !row.raw)
    .map((row) => row.text)
    .join("\n");
  const { width, height, fontScale } = useWindowDimensions();
  const showIcons = (width - 32) / fontScale >= 336;
  const lines = name.split("\n");
  const inset = 10;
  const gutter = 10 + String(lines.length).length * 10 * fontScale;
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
      router.navigate("/roster");
    };
    if (duplicate)
      confirmAction("Keep duplicate names as separate players?", apply, "Keep both");
    else apply();
  }

  return (
    <Page
      title={appName}
      footer={
        <>
          <Row wrap>
            <T bold flex>{list.length} {list.length === 1 ? "player" : "players"}</T>
            <T color={c.muted} size={14}>Remove numbering</T>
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
              icon={showIcons ? Users : undefined}
              label="Groups"
              onPress={() => router.navigate("/groups")}
            />
            <Btn
              flex
              icon={showIcons ? RotateCcw : undefined}
              quiet
              label="Reset"
              danger
              disabled={!players.length && !rows.length}
              onPress={() => {
                if (players.length) setClearing(true);
                else
                  confirmAction("Clear entered names?", () => {
                    setRows([]);
                    setTextH(0);
                  }, "Clear names", true);
              }}
            />
            <Btn
              flex
              primary
              icon={showIcons ? ArrowRight : undefined}
              label="Next"
              disabled={!list.length}
              onPress={next}
            />
          </Row>
        </>
      }
      right={
        <Btn
          label="Help"
          quiet
          only={width / fontScale < 360}
          icon={CircleHelp}
          onPress={() => setHelp(true)}
        />
      }
    >
      <View style={{ gap: 14 }}>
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
        <View
          style={{
            marginLeft: name ? gutter : 0,
            minHeight: Math.max(180, Math.min(height * 0.48, 460), textH),
          }}
        >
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
              paddingHorizontal: inset,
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
              paddingHorizontal: inset + 1,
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
                      left: -gutter - inset - 1,
                      width: gutter - 7,
                      textAlign: "right",
                      color: c.muted,
                      fontVariant: ["tabular-nums"],
                      fontSize: 14,
                      lineHeight: 26,
                      includeFontPadding: false,
                    }}
                  >
                    {++number}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>
      </View>

      {help && <HomeHelp close={() => setHelp(false)} />}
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
              router.navigate(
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
