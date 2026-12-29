import { useState } from "react";
import { Pressable, View } from "react-native";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react-native";
import { Btn, Row, T, Card, useTheme } from "./ui";
import { formatMatchDate } from "./shareCore";
export function Calendar({
  value,
  set,
}: {
  value: string;
  set: (day: string) => void;
}) {
  const [open, toggle] = useState(false),
    [month, change] = useState(() =>
      value ? new Date(value + "T12:00") : new Date(),
    );
  const c = useTheme(),
    y = month.getFullYear(),
    m = month.getMonth(),
    offset = (new Date(y, m, 1).getDay() + 6) % 7,
    count = new Date(y, m + 1, 0).getDate();
  function choose(day: string) {
    set(day);
    toggle(false);
  }
  return (
    <View style={{ gap: 8 }}>
      <Btn
        icon={CalendarDays}
        label={
          "Match date · " +
          (value ? formatMatchDate(value) : "Today")
        }
        onPress={() => toggle(!open)}
      />
      {open && (
        <Card style={{ padding: 8 }}>
          <Row>
            <Btn
              label="Previous month"
              only
              icon={ChevronLeft}
              onPress={() => change(new Date(y, m - 1, 1))}
            />
            <T flex bold>
              {month.toLocaleDateString(undefined, {
                month: "long",
                year: "numeric",
              })}
            </T>
            <Btn
              label="Next month"
              only
              icon={ChevronRight}
              onPress={() => change(new Date(y, m + 1, 1))}
            />
          </Row>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {["M", "T", "W", "T", "F", "S", "S"].map((s, i) => (
              <View key={i} style={{ width: "14.28%", alignItems: "center" }}>
                <T bold color={c.muted}>
                  {s}
                </T>
              </View>
            ))}
            {Array.from({ length: offset + count }, (_, i) => {
              const d = i - offset + 1,
                date = new Date(y, m, d),
                key = [
                  y,
                  String(m + 1).padStart(2, "0"),
                  String(d).padStart(2, "0"),
                ].join("-"),
                selected = value
                  ? key === value
                  : date.toDateString() === new Date().toDateString();
              return d < 1 ? (
                <View key={i} style={{ width: "14.28%" }} />
              ) : (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  accessibilityLabel={key}
                  accessibilityState={{ selected }}
                  onPress={() => choose(key)}
                  style={({ pressed }) => ({
                    width: "14.28%",
                    height: 44,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 14,
                    backgroundColor: selected ? c.soft : undefined,
                    opacity: pressed ? 0.55 : 1,
                  })}
                >
                  <T bold={selected} color={selected ? c.brand : c.ink}>
                    {d}
                  </T>
                </Pressable>
              );
            })}
          </View>
          <Btn
            label="Use today"
            onPress={() => {
              change(new Date());
              choose("");
            }}
          />
        </Card>
      )}
    </View>
  );
}
