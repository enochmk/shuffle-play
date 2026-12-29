import { useRouter } from "expo-router";
import {
  ArrowLeft,
  CalendarDays,
  Shuffle,
  SlidersHorizontal,
} from "lucide-react-native";
import { useApp } from "./state";
import { Calendar } from "./calendar";
import { Rules } from "./rules";
import { useState } from "react";
import { Switch, View } from "react-native";
import {
  Page,
  T,
  Btn,
  Row,
  Field,
  Sheet,
  Card,
  Step,
  OptionField,
  useTheme,
} from "./ui";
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
    <View style={{ gap: 18 }}>
      <OptionField
        label="Team mode"
        items={["Teams", "Size", "Both"]}
        value={config.mode}
        set={(mode) => set({ ...config, mode })}
      />
      {config.mode !== "Size" && (
        <Step
          stacked
          title="Number of teams"
          min={2}
          n={config.count}
          set={(count) => set({ ...config, count })}
        />
      )}
      {config.mode !== "Teams" && (
        <Step
          stacked
          title="Players per team"
          n={config.size}
          set={(size) => set({ ...config, size })}
        />
      )}
      <OptionField
        label="Extra players"
        items={["Distribute", "Bench"]}
        value={config.bench ? "Bench" : "Distribute"}
        set={(v) => set({ ...config, bench: v === "Bench" })}
      />
      <OptionField
        label="Team names"
        items={["Colours", "Letters", "Numbers", "Animals"]}
        value={config.naming}
        set={(naming) => set({ ...config, naming })}
      />
    </View>
  );
}

export function ModesScreen() {
  const router = useRouter();
  const c = useTheme();
  const { data, patch } = useApp();
  const { config, prefs, players } = data;
  const [rules, setRules] = useState(false);
  const available = players.filter((player) => !player.out).length;
  const p = plan(available, config);
  const sizes = Array.from(new Set(p.sizes)).reverse().join("–");
  const summary = p.error || p.count + " teams of " + sizes;
  const places =
    config.mode === "Both" ? p.count * p.size : available - p.bench;
  const close = () =>
    router.canDismiss() ? router.dismiss() : router.replace("/");

  return (
    <Page
      title="Modes"
      left={<Btn quiet only icon={ArrowLeft} label="Back" onPress={close} />}
      footer={
        <Row>
          <View style={{ flex: 1, gap: 4 }}>
            <T bold size={16} color={p.error ? c.ink : c.brand}>
              {summary}
            </T>
            <T size={13} color={c.muted}>
              {available} available
              {config.mode === "Both" && " · " + places + " places"}
              {p.bench > 0 && " · " + p.bench + " subs"}
              {!config.bench &&
                config.mode === "Both" &&
                p.extra > 0 &&
                " · " + p.extra + " extra"}
            </T>
          </View>
          <Btn primary label="Done" onPress={close} />
        </Row>
      }
    >
      <Card>
        <Row>
          <Shuffle size={20} color={c.brand} />
          <View style={{ flex: 1, gap: 4 }}>
            <T bold size={16}>
              Quick Mode
            </T>
            <T size={13} color={c.muted}>
              {prefs.quick
                ? "Random teams without player rules."
                : "Player rules and event details enabled."}
            </T>
          </View>
          <Switch
            accessibilityLabel="Quick Mode"
            value={prefs.quick}
            trackColor={{ true: c.brand, false: c.line }}
            onValueChange={(quick) => patch({ prefs: { ...prefs, quick } })}
          />
        </Row>
      </Card>
      <Card>
        <Setup config={config} set={(config) => patch({ config })} />
      </Card>
      {!prefs.quick && (
        <Card>
          <Row>
            <CalendarDays size={20} color={c.brand} />
            <T bold size={16} flex>
              Event details
            </T>
          </Row>
          <Field
            placeholder="Event name"
            value={data.title}
            onChangeText={(title) => patch({ title })}
          />
          <Calendar
            value={data.matchDate}
            set={(matchDate) => patch({ matchDate })}
          />
          <Btn
            icon={SlidersHorizontal}
            label="Balancing, captains and rules"
            onPress={() => setRules(true)}
          />
        </Card>
      )}
      {rules && (
        <Sheet title="Player rules" close={() => setRules(false)}>
          <Rules />
        </Sheet>
      )}
    </Page>
  );
}
