import { Calendar } from "./calendar";
import { Rules } from "./rules";
import { useState } from "react";
import { Switch } from "react-native";
import { Page, T, Btn, Row, Field, Sheet, Card, Step, Choices, useTheme } from "./ui";
import { plan, type Config } from "./draw";

// Mode choices only; used by the Modes screen and Settings defaults.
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

// Modes screen: its own page, reached from Squad Roll Call.
export function ModesScreen({
  config,
  set,
  quick,
  onQuick,
  title,
  onTitle,
  matchDate,
  onMatchDate,
  available,
  onDone,
}: {
  config: Config;
  set: (c: Config) => void;
  quick: boolean;
  onQuick: (v: boolean) => void;
  title: string;
  onTitle: (v: string) => void;
  matchDate: string;
  onMatchDate: (v: string) => void;
  available: number;
  onDone: () => void;
}) {
  const c = useTheme(),
    [rules, setRules] = useState(false),
    p = plan(available, config),
    summary =
      p.error ||
      p.count +
        " teams of " +
        Array.from(new Set(p.sizes)).reverse().join("–") +
        (p.bench ? " · " + p.bench + " subs" : "");
  return (
    <Page title="Modes" footer={<Btn primary label="Done" onPress={onDone} />}>
      <Card>
        <Row>
          <T bold size={18} flex>
            Quick Mode
          </T>
          <Switch
            accessibilityLabel="Quick Mode"
            value={quick}
            onValueChange={onQuick}
          />
        </Row>
        <T color={c.muted}>
          {quick
            ? "Simple random teams. Add players, set teams and size, shuffle and share — no profiles or confirmation needed."
            : "Advanced features are available below. Your settings are restored as they were."}
        </T>
      </Card>
      {!quick && (
        <>
          <Field
            placeholder="Event name"
            value={title}
            onChangeText={onTitle}
          />
          <Calendar value={matchDate} set={onMatchDate} />
        </>
      )}
      <Setup config={config} set={set} />
      {!quick && (
        <Btn
          label="Balancing, captains and rules"
          onPress={() => setRules(true)}
        />
      )}
      <T>
        {available} available ·{" "}
        {config.mode === "Both" ? p.count * p.size : available - p.bench}{" "}
        places · {config.mode === "Both" ? Math.max(0, p.extra) : p.bench}{" "}
        remaining
      </T>
      <T bold>{summary}</T>
      {rules && (
        <Sheet title="Player rules" close={() => setRules(false)}>
          <Rules />
        </Sheet>
      )}
    </Page>
  );
}
