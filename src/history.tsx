import { View } from "react-native";
import { memo, useCallback, useState } from "react";
import { useRouter } from "expo-router";
import { Star, Trash2, History as HistoryIcon } from "lucide-react-native";
import { Page, Card, T, Btn, Field, Row, useTheme } from "./ui";
import { useApp, confirmAction } from "./state";
import { formatMatchDate } from "./shareCore";
import type { Session } from "./draw";
const HistoryCard = memo(function HistoryCard({
  h,
  muted,
  onStar,
  onDelete,
  onReuse,
  onOpen,
}: {
  h: Session;
  muted: string;
  onStar: (h: Session) => void;
  onDelete: (h: Session) => void;
  onReuse: (h: Session) => void;
  onOpen: (h: Session) => void;
}) {
  return (
    <Card>
      <Row>
        <T size={20} flex bold>
          {h.title}
        </T>
        <Btn
          label="Favourite"
          only
          primary={h.star}
          icon={Star}
          onPress={() => onStar(h)}
        />
        <Btn
          danger
          quiet
          only
          icon={Trash2}
          label="Delete"
          onPress={() => onDelete(h)}
        />
      </Row>
      <T color={muted} size={13}>
        {h.matchDate
          ? "Match · " + formatMatchDate(h.matchDate)
          : new Date(h.date).toLocaleString()}
      </T>
      <Row wrap>
        <T bold>{h.teams.length} teams</T>
        <T color={muted}>{h.teams.flatMap((t) => t.players).length} playing</T>
        <T color={muted}>{h.bench.length} subs</T>
      </Row>
      <Row>
        <Btn flex label="Reuse roster" onPress={() => onReuse(h)} />
        <Btn flex primary label="Open draw" onPress={() => onOpen(h)} />
      </Row>
    </Card>
  );
});
export function History() {
  const { data, patch, show } = useApp(),
    { history } = data,
    router = useRouter(),
    c = useTheme();
  const [query, set] = useState(""),
    [stars, filter] = useState(false);
  const results = history.filter(
    (h) =>
      (!stars || h.star) &&
      [
        h.title,
        ...h.teams.flatMap((t) => [t.name, ...t.players.map((p) => p.name)]),
        ...h.bench.map((p) => p.name),
      ]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const current = data.current;
  const onStar = useCallback(
    (h: Session) => {
      let next = { ...h, star: !h.star };
      patch({
        history: history.map((v) => (v === h ? next : v)),
        ...(current?.id === h.id ? { current: next } : {}),
      });
    },
    [history, current, patch],
  );
  const onDelete = useCallback(
    (h: Session) =>
      confirmAction("Delete this draw?", () =>
        patch({
          history: history.filter((v) => v !== h),
          current: current?.id === h.id ? null : current,
        }), "Delete", true,
      ),
    [history, current, patch],
  );
  const onReuse = useCallback(
    (h: Session) =>
      confirmAction("Replace the current roster with these players?", () => {
        patch({
          players: [...h.teams.flatMap((t) => t.players), ...h.bench],
          title: h.title,
          matchDate: "",
          config: h.config,
          current: null,
        });
        router.navigate("/");
      }, "Load roster", true),
    [patch, router],
  );
  const onOpen = useCallback(
    (h: Session) => {
      show(false);
      // Saved history is an official, read-only result; never reopen it
      // as an editable draft.
      patch({
        current: {
          ...h,
          stage: "finalized",
          startersAccepted: true,
          substitutesAccepted: true,
        },
      });
      router.navigate("/results");
    },
    [patch, show, router],
  );
  return (
    <Page title="History">
      <Row>
        <Field
          style={{ flex: 1 }}
          placeholder="Search draws or players"
          value={query}
          onChangeText={set}
        />
        <Btn
          icon={Star}
          only
          primary={stars}
          label="Favourites"
          onPress={() => filter(!stars)}
        />
      </Row>
      {!results.length && (
        <View style={{ paddingVertical: 32, alignItems: "center", gap: 12 }}>
          <HistoryIcon size={28} color={c.brand} />
          <T bold size={18}>
            {history.length
              ? "No matching draws"
              : "Your saved draws will appear here"}
          </T>
        </View>
      )}
      {results.map((h) => (
        <HistoryCard
          key={h.id}
          h={h}
          muted={c.muted}
          onStar={onStar}
          onDelete={onDelete}
          onReuse={onReuse}
          onOpen={onOpen}
        />
      ))}
    </Page>
  );
}
