import { useState } from "react";
import { View } from "react-native";
import { Clock3 } from "lucide-react-native";
import { Btn, Card, Field, Row, T, useTheme } from "./ui";
import { formatMatchTime } from "./shareCore";

export function Kickoff({
  value,
  set,
}: {
  value: string;
  set: (v: string) => void;
}) {
  const c = useTheme();
  const [open, show] = useState(false);
  const [hour, setHour] = useState("");
  const [minute, setMinute] = useState("");
  const time = hour.padStart(2, "0") + ":" + minute.padStart(2, "0");
  const valid = !!hour && !!minute && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);

  function apply(next: string) {
    set(next);
    show(false);
  }

  if (!open)
    return (
      <Btn
        icon={Clock3}
        label={
          value ? "Kick-off · " + formatMatchTime(value) : "Add kick-off time"
        }
        onPress={() => {
          const [h, m] = (value || "15:00").split(":");
          setHour(h);
          setMinute(m ?? "");
          show(true);
        }}
      />
    );

  return (
    <Card style={{ backgroundColor: c.bg, padding: 12 }}>
      <Row>
        <T bold flex>
          Kick-off time
        </T>
        {!!value && (
          <Btn quiet danger label="Clear" onPress={() => apply("")} />
        )}
      </Row>
      <Row>
        {[
          { title: "Hour", hint: "00–23", text: hour, edit: setHour },
          { title: "Minute", hint: "00–59", text: minute, edit: setMinute },
        ].map(({ title, hint, text, edit }) => (
          <View key={title} style={{ flex: 1, gap: 6 }}>
            <T color={c.muted} size={13}>
              {title} · {hint}
            </T>
            <Field
              accessibilityLabel={"Kick-off " + title.toLowerCase()}
              keyboardType="number-pad"
              inputMode="numeric"
              maxLength={2}
              selectTextOnFocus
              value={text}
              onChangeText={(v) => edit(v.replace(/\D/g, ""))}
              style={{
                textAlign: "center",
                fontSize: 22,
                paddingHorizontal: 4,
              }}
            />
          </View>
        ))}
      </Row>
      <T bold color={valid ? c.brand : c.benchFg}>
        {valid ? formatMatchTime(time) : "Enter a time from 00:00 to 23:59."}
      </T>
      <Row>
        <Btn flex label="Cancel" onPress={() => show(false)} />
        <Btn
          flex
          primary
          label="Set time"
          disabled={!valid}
          onPress={() => apply(time)}
        />
      </Row>
    </Card>
  );
}
