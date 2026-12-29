import { appName } from "./brand";
import { useState, useRef } from "react";
import { View, Share, Platform } from "react-native";
import { setStringAsync } from "expo-clipboard";
import { T, Sheet, Btn, Row, Choices, Field } from "./ui";
import { useApp, notice } from "./state";
import type { Session } from "./draw";
import { output } from "./files";
export const templates = ["Classic", "Pitch", "Dark", "Minimal"];
export function Export({ s, close }: { s: Session; close: () => void }) {
  const {
      data: { prefs },
    } = useApp(),
    [style, set] = useState(prefs.template),
    [i, select] = useState(-1),
    [title, rename] = useState(s.title),
    [busy, setBusy] = useState(false),
    ref = useRef<React.ComponentRef<typeof View>>(null);
  const all = [
    ...s.teams,
    ...(s.bench.length
      ? [
          {
            name: "Substitutes",
            players: s.bench,
            color: "#64748b",
            captain: "",
          },
        ]
      : []),
  ];
  const teams = (i < 0 ? all : [all[i]]).map((t) => ({
    ...t,
    lines: t.players.map(
      (p, j) => j + 1 + ". " + p.name + (p.id === t.captain ? " (C)" : ""),
    ),
  }));
  const date = prefs.date
      ? new Date(
          s.matchDate ? s.matchDate + "T12:00" : s.date,
        ).toLocaleDateString()
      : "",
    brand = prefs.branding ? `Made with ${appName}` : "";
  const message = [
    title,
    date,
    ...teams.map((t) => "*" + t.name + "*\n" + t.lines.join("\n")),
    brand,
  ]
    .filter(Boolean)
    .join("\n\n");
  const pitch = style === "Pitch",
    dark = style === "Dark" || pitch,
    ink = dark ? "white" : "#092d24";
  async function image(save: boolean) {
    if (busy) return;
    setBusy(true);
    try {
      await output(ref.current!, save);
      if (save)
        notice(Platform.OS === "web" ? "Downloaded" : "Saved to photos");
    } catch (e) {
      notice(String(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet title="Share teams" close={close}>
      <Field placeholder="Event title" value={title} onChangeText={rename} />
      <Choices items={templates} value={style} set={set} />
      <Row wrap>
        {["All teams", ...all.map((t) => t.name)].map((name, j) => (
          <Btn
            key={j}
            label={name}
            primary={j - 1 === i}
            onPress={() => select(j - 1)}
          />
        ))}
      </Row>
      <Row>
        <Btn
          flex
          primary
          disabled={busy}
          label="Share PNG"
          onPress={() => image(false)}
        />
        <Btn
          flex
          disabled={busy}
          label="Save PNG"
          onPress={() => image(true)}
        />
      </Row>
      <Row>
        <Btn
          flex
          label="Copy text"
          onPress={() =>
            setStringAsync(message)
              .then(() => notice("Copied"))
              .catch(() => notice("Clipboard unavailable"))
          }
        />
        <Btn
          flex
          label="Share text"
          onPress={() =>
            Share.share({ message }).catch(() =>
              notice("Use Copy text on this device."),
            )
          }
        />
      </Row>
      <View
        collapsable={false}
        ref={ref}
        style={{
          padding: 16,
          gap: 14,
          backgroundColor: pitch
            ? "#096643"
            : dark
              ? "#11221f"
              : style === "Minimal"
                ? "white"
                : "#eef3f1",
        }}
      >
        {pitch && (
          <View
            style={{
              position: "absolute",
              inset: 6,
              borderColor: "#ffffff66",
              borderWidth: 2,
              justifyContent: "center",
              alignItems: "center",
            }}
          >
            <View
              style={{
                borderRadius: 65,
                width: 130,
                height: 130,
                borderColor: "#ffffff66",
                borderWidth: 2,
              }}
            />
            <View
              style={{
                height: 2,
                width: "100%",
                backgroundColor: "#ffffff66",
                position: "absolute",
              }}
            />
          </View>
        )}
        <T size={24} bold color={ink}>
          {title}
        </T>
        {!!date && <T color={ink}>{date}</T>}
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {teams.map((t, j) => (
            <View
              key={j}
              style={{
                width:
                  teams.length === 1 || style === "Minimal" ? "100%" : "48%",
                gap: 5,
                padding: 10,
                borderTopWidth: 5,
                borderTopColor: t.color,
                backgroundColor: dark ? "#061511bb" : "white",
                borderRadius: 9,
              }}
            >
              <T bold color={ink}>
                {t.name}
              </T>
              {t.lines.map((l) => (
                <T key={l} size={14} color={ink}>
                  {l}
                </T>
              ))}
            </View>
          ))}
        </View>
        {!!brand && (
          <T bold size={12} color={ink}>
            {brand}
          </T>
        )}
      </View>
    </Sheet>
  );
}
