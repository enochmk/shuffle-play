import { memo, useCallback, useState } from "react";
import { useRouter } from "expo-router";
import { Star, Trash2, Copy, Pencil } from "lucide-react-native";
import { Page, Card, T, Btn, Sheet, Field, Row, useTheme } from "./ui";
import { useApp, uid, confirmAction } from "./state";
import { parse, type Session } from "./draw";
import { formatMatchDate } from "./shareCore";
export function Groups() {
  const { data, patch } = useApp(),
    { groups, players } = data,
    router = useRouter();
  const [id, edit] = useState(""),
    [name, rename] = useState(""),
    [text, set] = useState("");
  function start(id: string, name: string, list: typeof players) {
    edit(id);
    rename(name);
    set(list.map((p) => p.name).join("\n"));
  }
  const names = parse(text);
  function save() {
    const old = groups.find((g) => g.id === id)?.players ?? players;
    const pool = [...old];
    const group = {
      id: id === "new" ? uid() : id,
      name: name.trim(),
      players: names.map((name) => {
        let i = pool.findIndex((p) => p.name === name);
        return {
          ...(i < 0 ? { name, id: uid() } : pool.splice(i, 1)[0]),
          out: false,
          lock: undefined,
        };
      }),
    };
    patch({ groups: [group, ...groups.filter((g) => g.id !== id)] });
    edit("");
  }
  return (
    <Page
      title="Groups"
      right={<Btn label="New group" onPress={() => start("new", "", [])} />}
    >
      {!!players.length && (
        <Btn
          primary
          label={"Save roster · " + players.length}
          onPress={() => start("new", data.title, players)}
        />
      )}
      {!groups.length && (
        <Card>
          <T bold size={19}>
            Your regulars
          </T>
          <T>
            Save a squad once. On matchday, load it and tap anyone sitting out.
          </T>
        </Card>
      )}
      {groups.map((g) => (
        <Card key={g.id}>
          <Row>
            <T bold flex size={19}>
              {g.name}
            </T>
            <Btn
              label="Edit"
              only
              quiet
              icon={Pencil}
              onPress={() => start(g.id, g.name, g.players)}
            />
            <Btn
              label="Duplicate"
              only
              quiet
              icon={Copy}
              onPress={() => start("new", g.name + " copy", g.players)}
            />
            <Btn
              label="Delete"
              danger
              only
              quiet
              icon={Trash2}
              onPress={() =>
                confirmAction("Delete " + g.name + "?", () =>
                  patch({ groups: groups.filter((v) => v !== g) }),
                )
              }
            />
          </Row>
          <T>{g.players.map((p) => p.name).join(" · ")}</T>
          <Btn
            label={"Load " + g.players.length + " players"}
            onPress={() => {
              const load = () => {
                patch({
                  title: g.name,
                  matchDate: "",
                  players: g.players,
                  config: data.prefs.defaults,
                  current: null,
                });
                router.navigate("/");
              };
              if (players.length)
                confirmAction("Replace the current roster?", load);
              else load();
            }}
          />
        </Card>
      ))}
      {!!id && (
        <Sheet title="Group details" close={() => edit("")}>
          <Field placeholder="Group name" value={name} onChangeText={rename} />
          <T>{names.length} members · one per line</T>
          <Field
            multiline
            placeholder="Player names"
            style={{ height: 200, textAlignVertical: "top" }}
            value={text}
            onChangeText={set}
          />
          <Btn
            label="Save group"
            primary
            disabled={!names.length || !name.trim()}
            onPress={() =>
              new Set(names.map((n) => n.toLowerCase())).size === names.length
                ? save()
                : confirmAction("Keep duplicate names?", save)
            }
          />
        </Sheet>
      )}
    </Page>
  );
}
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
      <T color={muted}>
        {h.matchDate
          ? "Match · " + formatMatchDate(h.matchDate)
          : new Date(h.date).toLocaleString()}
      </T>
      <T>
        {h.teams.length} teams · {h.teams.flatMap((t) => t.players).length}{" "}
        playing · {h.bench.length} subs
      </T>
      <Row>
        <Btn
          flex
          label="Reuse roster"
          onPress={() => onReuse(h)}
        />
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
        }),
      ),
    [history, current, patch],
  );
  const onReuse = useCallback(
    (h: Session) =>
      confirmAction("Load these players into Shuffle?", () => {
        patch({
          players: [...h.teams.flatMap((t) => t.players), ...h.bench],
          title: h.title,
          matchDate: "",
          config: h.config,
          current: null,
        });
        router.navigate("/");
      }),
    [patch, router],
  );
  const onOpen = useCallback(
    (h: Session) => {
      show(false);
      patch({ current: h });
      router.navigate("/");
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
          primary={stars}
          label="Favourites"
          onPress={() => filter(!stars)}
        />
      </Row>
      {!results.length && (
        <Card>
          <T bold>
            {history.length
              ? "No matching draws"
              : "Your saved draws will appear here"}
          </T>
        </Card>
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
