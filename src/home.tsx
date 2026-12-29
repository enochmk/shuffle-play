import { Kit } from "./kit";
import { appName } from "./brand";
import { useState } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import {
  Shuffle,
  ClipboardList,
  Users,
  Plus,
  SlidersHorizontal,
  ArrowRight,
} from "lucide-react-native";
import * as Clipboard from "expo-clipboard";
import { Page, T, Btn, Row, Field, Sheet, Card, useTheme, Toggle } from "./ui";
import { uid, useApp, confirmAction, notice } from "./state";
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
  const [name, input] = useState(""),
    [sheet, open] = useState(""),
    [bulk, paste] = useState(""),
    [removeNumbering, setRemoveNumbering] = useState(false);
  const n = players.filter((player) => !player.out).length,
    p = plan(n, config),
    names = parse(bulk, removeNumbering),
    entries = parse(name, false);
  const sizes = [...new Set(p.sizes)].reverse().join("–");
  const draft = data.current && !isFinalized(data.current) ? data.current : null;

  function add(list: string[], replace = false) {
    list = list.map((name) => name.replace(/\s+/g, " ").trim()).filter(Boolean);
    if (!list.length) return;
    const base = replace ? [] : players;
    const seen = new Set(base.map((a) => a.name.toLowerCase()));
    const duplicate = list.some((a) => {
      const key = a.toLowerCase();
      if (seen.has(key)) return true;
      seen.add(key);
      return false;
    });
    const apply = () => {
      patch({
        players: [...base, ...list.map((name) => ({ id: uid(), name }))],
        ...(replace ? { config: { ...config, rules: [] } } : {}),
      });
      input("");
      paste("");
      open("");
      router.push("/roster");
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
    <Page title={appName}>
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

      {!!players.length && (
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
              value={
                config.mode +
                (data.prefs.quick ? " · Quick Mode" : " · Advanced")
              }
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
              {n} {n === 1 ? "player" : "players"} available
            </T>
            {p.error ? (
              <>
                <T bold color={c.benchFg}>
                  {p.error}
                </T>
                {p.minimum > n && (
                  <T color={c.muted}>
                    {p.minimum - n} more{" "}
                    {p.minimum - n === 1 ? "player" : "players"} needed for{" "}
                    {config.count} teams of {config.size}
                  </T>
                )}
              </>
            ) : (
              <T color={c.muted}>
                {p.count} teams × {sizes} · {n - p.bench} starters
                {p.bench ? " · " + p.bench + " substitutes" : ""}
              </T>
            )}
          </Card>

          <Btn
            primary
            flex
            icon={Shuffle}
            label="Shuffle teams"
            disabled={!!p.error}
            onPress={() => router.push("/roster")}
          />
          {!!p.error && (
            <T color={c.muted}>
              Review the roster to see who is present before generating teams.
            </T>
          )}
        </>
      )}

      {sheet === "paste" && (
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
      )}
    </Page>
  );
}
