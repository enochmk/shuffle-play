import { appName } from "./brand";
import { useEffect, useState, useRef } from "react";
import { Platform, View } from "react-native";
import { key, schedule, type Game, type Score } from "./games";
import { T, Row, Card, OptionField, Step, Btn, Sheet, useTheme } from "./ui";
import { useApp, notice, confirmAction } from "./state";
import type { Session } from "./draw";
function Clock() {
  const c = useTheme();
  const [minutes, set] = useState(10),
    [left, tick] = useState(600),
    [end, run] = useState(0);
  const notification = useRef(""),
    generation = useRef(0);
  function cancel() {
    generation.current++;
    const id = notification.current;
    notification.current = "";
    if (id)
      import("expo-notifications")
        .then((n) => n.cancelScheduledNotificationAsync(id))
        .catch(() => {});
  }
  useEffect(() => () => cancel(), []);
  useEffect(() => {
    if (!end) return;
    const timer = setInterval(() => {
      const t = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      tick(t);
      if (!t) {
        run(0);
        notice("Full time!");
      }
    }, 300);
    return () => clearInterval(timer);
  }, [end]);
  async function start() {
    const finish = Date.now() + left * 1000;
    run(finish);
    if (Platform.OS === "web") return;
    const token = ++generation.current;
    try {
      const n = await import("expo-notifications");
      if (
        !(await n.requestPermissionsAsync()).granted ||
        token !== generation.current ||
        finish <= Date.now()
      )
        return;
      const id = await n.scheduleNotificationAsync({
        content: { title: appName, body: "Full time!", sound: "default" },
        trigger: {
          type: n.SchedulableTriggerInputTypes.DATE,
          date: new Date(finish),
        },
      });
      if (token !== generation.current)
        await n.cancelScheduledNotificationAsync(id);
      else notification.current = id;
    } catch {
      /* Keep the in-app alarm available. */
    }
  }
  return (
    <Card>
      <Row>
        <T flex bold>
          Match timer
        </T>
        <T bold color={c.brand} size={32}>
          {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
        </T>
      </Row>
      {!end && (
        <Step
          title="Minutes"
          min={1}
          max={180}
          n={minutes}
          set={(m) => {
            set(m);
            tick(m * 60);
          }}
        />
      )}
      <Row>
        <Btn
          primary
          flex
          disabled={!left}
          label={end ? "Pause" : left === minutes * 60 ? "Start" : "Resume"}
          onPress={() => {
            if (end) {
              cancel();
              run(0);
            } else start();
          }}
        />
        <Btn
          label="Reset"
          onPress={() => {
            cancel();
            run(0);
            tick(minutes * 60);
          }}
        />
      </Row>
      <T size={13} color={c.muted}>
        Keep fixtures open for the timer. Closing stops it.
      </T>
    </Card>
  );
}
function ScoreCard({
  g,
  s,
  score,
  record,
}: {
  g: Game;
  s: Session;
  score?: Score;
  record: (v: Score) => void;
}) {
  const [a, setA] = useState(score?.[0] ?? 0),
    [b, setB] = useState(score?.[1] ?? 0);
  const recorded = score ? score.join("-") : "";
  const [seen, setSeen] = useState(recorded);
  if (recorded !== seen) {
    // Reflect external changes (cleared later rounds, undo) instead of
    // leaving stale local scores on screen.
    setSeen(recorded);
    const [x, y] = recorded ? recorded.split("-").map(Number) : [0, 0];
    setA(x);
    setB(y);
  }
  return (
    <Card>
      <T bold>
        Round {g.round}
        {score ? " · Final " + score.join("–") : ""}
      </T>
      <Step title={s.teams[g.a].name} n={a} min={0} set={setA} />
      <Step title={s.teams[g.b].name} n={b} min={0} set={setB} />
      <Btn primary label="Record score" onPress={() => record([a, b])} />
    </Card>
  );
}
export function Matches({ s, close }: { s: Session; close: () => void }) {
  const { save } = useApp(),
    comp = s.competition ?? { format: "Round robin", scores: {} },
    { scores, format } = comp;
  const { games, winner, table } = schedule(s.teams.length, comp);
  const [page, go] = useState(1);
  const pages = Math.ceil(games.length / 12),
    current = Math.min(page, pages);
  const next = games.find((g) => !scores[key(g)]);
  function record(g: Game, v: Score) {
    if (format === "Knockout" && v[0] === v[1])
      return notice("Include penalties to break the tie.");
    const commit = () => {
      let values = { ...scores, [key(g)]: v };
      if (format === "Knockout")
        for (const game of games)
          if (game.round > g.round) delete values[key(game)];
      save({ ...s, competition: { format, scores: values } });
    };
    if (
      format === "Knockout" &&
      games.some((k) => k.round > g.round && scores[key(k)])
    )
      confirmAction("Clear later rounds and update this score?", commit, "Update", true);
    else commit();
  }
  return (
    <Sheet title="Fixtures" close={close}>
      <OptionField
        label="Competition format"
        items={["Round robin", "Knockout"]}
        value={format}
        set={(f) => {
          if (f === format) return;
          const change = () => {
            go(1);
            save({ ...s, competition: { format: f, scores: {} } });
          };
          if (Object.keys(scores).length)
            confirmAction("Change format and reset scores?", change, "Reset scores", true);
          else change();
        }}
      />
      <T bold size={19}>
        {next
          ? "Next · " + s.teams[next.a].name + " vs " + s.teams[next.b].name
          : winner === undefined
            ? "Joint first · " +
              table
                ?.filter(
                  (t) =>
                    t.points === table[0].points &&
                    t.gf === table[0].gf &&
                    t.gd === table[0].gd,
                )
                .map((t) => s.teams[t.i].name)
                .join(", ")
            : "Winner · " + s.teams[winner].name}
      </T>
      <Clock />
      {table && (
        <Card>
          <T bold size={18}>
            Standings
          </T>
          <Row>
            <T flex bold>
              Team
            </T>
            {["P", "GD", "Pts"].map((label) => (
              <View key={label} style={{ width: 42, alignItems: "center" }}>
                <T size={13} bold>
                  {label}
                </T>
              </View>
            ))}
          </Row>
          {table.map((t) => (
            <Row key={t.i}>
              <T bold flex>
                {s.teams[t.i].name}
              </T>
              {[t.played, t.gd, t.points].map((value, i) => (
                <View key={i} style={{ width: 42, alignItems: "center" }}>
                  <T size={i === 2 ? 17 : 15} bold={i === 2}>{value}</T>
                </View>
              ))}
            </Row>
          ))}
          <T size={13}>P = Played, GD = Goal difference, Pts = Points</T>
        </Card>
      )}
      {pages > 1 && (
        <Step title="Fixture page" n={current} max={pages} set={go} />
      )}
      {games.slice((current - 1) * 12, current * 12).map((g) => (
        <ScoreCard
          key={format + key(g)}
          s={s}
          g={g}
          score={scores[key(g)]}
          record={(v) => record(g, v)}
        />
      ))}
    </Sheet>
  );
}
