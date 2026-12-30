import { pitch } from "./theme";
import { Deal } from "./kit";
import { useEffect, useState } from "react";
import { View } from "react-native";
import { Page, Card, T, Btn } from "./ui";
import type { Team } from "./draw";

// Shuffling animation screen: generating teams, then generating substitutes.
export function Reveal({
  teams,
  substitutes,
  done,
}: {
  teams: Team[];
  substitutes: number;
  done: () => void;
}) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    // Last kit finishes at (shown-1)*100ms delay + 400ms spring.
    const shown = Math.min(teams.length, 4),
      perPhase = (shown - 1) * 100 + 450;
    if (!substitutes) {
      const timer = setTimeout(done, perPhase);
      return () => clearTimeout(timer);
    }
    const swap = setTimeout(() => setPhase(1), perPhase),
      end = setTimeout(done, perPhase * 2);
    return () => {
      clearTimeout(swap);
      clearTimeout(end);
    };
  }, [done, teams.length, substitutes]);
  const subsPhase = phase === 1 && substitutes > 0;
  return (
    <Page title="Drawing teams" footer={<Btn label="Skip" onPress={done} />}>
      <Card
        style={{
          backgroundColor: pitch.green,
          alignItems: "center",
          paddingVertical: 38,
        }}
      >
        <T color={pitch.lime} bold>
          {subsPhase
            ? substitutes + (substitutes === 1 ? " SUBSTITUTE" : " SUBSTITUTES")
            : teams.length + " TEAMS"}
        </T>
        <View
          style={{
            height: 230,
            alignItems: "center",
            justifyContent: "center",
            width: "100%",
          }}
        >
          {subsPhase ? (
            <T color="white" bold size={22}>
              {substitutes} waiting on the bench
            </T>
          ) : (
            teams.slice(0, 4).map((team, i) => (
              <Deal
                key={i}
                color={team.color}
                count={Math.min(teams.length, 4)}
                index={i}
              />
            ))
          )}
        </View>
        <T color="white" bold size={22}>
          {subsPhase ? "Generating substitutes…" : "Generating teams…"}
        </T>
      </Card>
    </Page>
  );
}
