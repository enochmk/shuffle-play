import { useState } from "react";
import { useRouter } from "expo-router";
import { Trash2, Copy, Pencil, Users, Plus } from "lucide-react-native";
import { View } from "react-native";
import { Page, Card, T, Btn, Sheet, Field, Row, useTheme } from "./ui";
import { useApp, uid, confirmAction } from "./state";
import { parse } from "./draw";
export function Groups() {
  const c = useTheme();
  const { data, patch } = useApp(),
    { groups, players } = data,
    router = useRouter();
  const [expanded, expand] = useState("");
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
      right={
        <Btn
          icon={Plus}
          label="New group"
          onPress={() => start("new", "", [])}
        />
      }
    >
      {!!players.length && (
        <Btn
          primary
          label={"Save roster · " + players.length}
          onPress={() => start("new", data.title, players)}
        />
      )}
      {!groups.length && (
        <View style={{ paddingVertical: 24, gap: 12 }}>
          <Users size={28} color={c.brand} />
          <T bold size={19}>
            Your regulars
          </T>
          <T color={c.muted}>
            Save a squad here, then load it on matchday and uncheck anyone sitting out.
          </T>
        </View>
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
                  patch({ groups: groups.filter((v) => v !== g) }), "Delete", true,
                )
              }
            />
          </Row>
          <T color={c.muted}>
            {(expanded === g.id ? g.players : g.players.slice(0, 6))
              .map((p) => p.name)
              .join(" · ")}
          </T>
          {g.players.length > 6 && (
            <Btn
              quiet
              label={
                expanded === g.id
                  ? "Show fewer"
                  : "Show " + (g.players.length - 6) + " more"
              }
              onPress={() => expand(expanded === g.id ? "" : g.id)}
            />
          )}
          <Btn
            label={"Add " + g.players.length + " players"}
            onPress={() => {
              const ids = new Set(players.map((player) => player.id));
              const additions = g.players.filter((player) => !ids.has(player.id));
              if (additions.length) {
                patch({
                  ...(!players.length && { title: g.name, matchDate: "" }),
                  players: [...players, ...additions],
                });
              }
              router.navigate("/");
            }}
          />
        </Card>
      ))}
      {!!id && (
        <Sheet title="Group details" close={() => edit("")}>
          <T bold>Group name</T>
          <Field placeholder="Group name" value={name} onChangeText={rename} />
          <T bold>{names.length} members, one per line</T>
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
                : confirmAction("Keep duplicate names?", save, "Keep both")
            }
          />
        </Sheet>
      )}
    </Page>
  );
}
