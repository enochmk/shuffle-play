import { Platform } from "react-native";
import {
  Save,
  Shuffle,
  Sparkles,
  Volume2,
  Vibrate,
  Zap,
  type LucideIcon,
} from "lucide-react-native";
import { Page } from "./ui";
import { Back, SettingsGroup, ToggleRow, usePrefs } from "./settingsShared";

export function DrawSettings() {
  const { p, update } = usePrefs();
  const items: {
    k: "shake" | "motion" | "sound" | "haptics" | "auto" | "quick";
    label: string;
    icon: LucideIcon;
    hide?: boolean;
  }[] = [
    { k: "shake", label: "Shake to reshuffle", icon: Vibrate, hide: Platform.OS === "web" },
    { k: "motion", label: "Animated reveal", icon: Sparkles },
    { k: "sound", label: "Sound effects", icon: Volume2 },
    { k: "haptics", label: "Haptics", icon: Zap },
    { k: "auto", label: "Save draws automatically", icon: Save },
    { k: "quick", label: "Quick Mode", icon: Shuffle },
  ];
  const visible = items.filter((i) => !i.hide);
  return (
    <Page title="Draw preferences" left={<Back />}>
      <SettingsGroup>
        {visible.map((item, i) => (
          <ToggleRow
            key={item.k}
            first={i === 0}
            icon={item.icon}
            label={item.label}
            checked={p[item.k]}
            onChange={(v) => update({ [item.k]: v })}
          />
        ))}
      </SettingsGroup>
    </Page>
  );
}
