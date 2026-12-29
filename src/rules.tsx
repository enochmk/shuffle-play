import { useState } from "react";
import { OptionField, Step, T, Btn, Row, Card } from "./ui";
import { useApp } from "./state";
import { plan } from "./draw";
export function Rules() {
  const {
      data: { config, players },
      patch,
    } = useApp(),
    [first, choose] = useState(""),
    [second, pair] = useState("");
  const active = players.filter((p) => !p.out),
    { count } = plan(active.length, config),
    p = active.find((p) => p.id === first);
  const label = (id: string) => players.find((v) => v.id === id)?.name;
  function rule(together: boolean) {
    patch({
      config: {
        ...config,
        rules: [...config.rules, { a: first, b: second, together }],
      },
    });
    pair("");
  }
  return (
    <>
      <OptionField
        label="Draw method"
        items={["Random", "Balanced"]}
        value={config.balanced ? "Balanced" : "Random"}
        set={(v) =>
          patch({ config: { ...config, balanced: v === "Balanced" } })
        }
      />
      <OptionField
        label="Captains"
        items={["No captains", "Draw captains"]}
        value={config.captains ? "Draw captains" : "No captains"}
        set={(v) =>
          patch({ config: { ...config, captains: v === "Draw captains" } })
        }
      />
      <T bold>Player profiles</T>
      <T>
        Pick a player to rate, lock or pair. Locked and paired players skip the
        bench.
      </T>
      <Row wrap>
        {active.map((v, i) => (
          <Btn
            key={v.id}
            primary={first === v.id}
            label={i + 1 + ". " + v.name + (v.lock ? " → " + v.lock : "")}
            onPress={() => {
              choose(v.id);
              pair("");
            }}
          />
        ))}
      </Row>
      {p && (
        <Card>
          <T bold>{p.name}</T>
          <Step
            title="Skill"
            n={p.skill ?? 3}
            max={5}
            set={(skill) =>
              patch({
                players: players.map((v) => (v === p ? { ...v, skill } : v)),
              })
            }
          />
          <OptionField
            label="Position"
            items={["Any", "Keeper", "Defence", "Midfield", "Forward"]}
            value={p.position || "Any"}
            set={(position) =>
              patch({
                players: players.map((v) =>
                  v === p
                    ? { ...v, position: position === "Any" ? "" : position }
                    : v,
                ),
              })
            }
          />
          <Step
            title="Team lock (0 off)"
            min={0}
            max={count}
            n={p.lock ?? 0}
            set={(lock) =>
              patch({
                players: players.map((v) => (v === p ? { ...v, lock } : v)),
              })
            }
          />
          <T bold>Pair with</T>
          <Row wrap>
            {active.map(
              (v, i) =>
                v !== p && (
                  <Btn
                    key={v.id}
                    primary={v.id === second}
                    label={i + 1 + ". " + v.name}
                    onPress={() => pair(v.id)}
                  />
                ),
            )}
          </Row>
          {!!second && (
            <Row>
              <Btn flex label="Together" onPress={() => rule(true)} />
              <Btn flex label="Apart" onPress={() => rule(false)} />
            </Row>
          )}
        </Card>
      )}
      {config.rules.map((r, i) => (
        <Btn
          key={i}
          label={label(r.a) + (r.together ? " + " : " ≠ ") + label(r.b) + "  ×"}
          onPress={() =>
            patch({
              config: { ...config, rules: config.rules.filter((v) => v !== r) },
            })
          }
        />
      ))}
      <Btn
        danger
        quiet
        label="Clear locks and pairs"
        onPress={() =>
          patch({
            config: { ...config, rules: [] },
            players: players.map((p) => ({ ...p, lock: 0 })),
          })
        }
      />
    </>
  );
}
