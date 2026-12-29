import type { Config, Player } from "./draw";

// Quick Mode reuses the standard draw engine with advanced constraints
// switched off for that draw only. The stored advanced config and player
// locks are left untouched, so switching back restores them as they were.
// Manual team numbers, players per team, bench choice and team naming
// are user configuration, not advanced features, and are preserved.
export function quickConfig(config: Config): Config {
  return { ...config, balanced: false, captains: false, rules: [] };
}

export function quickRoster(roster: Player[]): Player[] {
  return roster.map((p) => ({ ...p, lock: 0 }));
}
