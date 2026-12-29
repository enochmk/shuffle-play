import type { Data } from "./state";
import type { Session } from "./draw";

// History can be opened while Home has a different roster. Only reset the
// matching one, and keep its original entry order (including absent members).
export function finishDraw(data: Data, draw: Session, groupId: string): Data {
  const participants = [...draw.teams.flatMap((t) => t.players), ...draw.bench];
  const ids = new Set(participants.map((p) => p.id));
  const present = data.players.filter((p) => !p.out);
  const matches =
    present.length === ids.size && present.every((p) => ids.has(p.id));
  const players = (matches ? data.players : participants).map((p) => ({
    ...p,
    out: false,
    lock: undefined,
  }));
  // A history snapshot has team order, not the original entry order.
  const byId = new Map(players.map((p) => [p.id, p]));
  const exists = data.groups.some(
    (group) =>
      group.players.length === players.length &&
      group.players.every((p, i) => {
        const other = matches ? players[i] : byId.get(p.id);
        return (
          other &&
          p.id === other.id &&
          p.name === other.name &&
          p.skill === other.skill &&
          p.position === other.position
        );
      }),
  );
  const group = { id: groupId, name: draw.title.trim() || "Matchday", players };
  return {
    ...data,
    current: null,
    groups: exists ? data.groups : [group, ...data.groups],
    history: data.history.some((h) => h.id === draw.id)
      ? data.history.map((h) => (h.id === draw.id ? draw : h))
      : [draw, ...data.history],
    ...(matches || !data.players.length
      ? {
          players: [],
          title: "Matchday",
          matchDate: "",
          config: data.prefs.defaults,
        }
      : {}),
  };
}
