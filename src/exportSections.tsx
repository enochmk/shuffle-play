import type { ComponentRef } from "react";
import { Pressable, ScrollView, View, useWindowDimensions } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Share2, Check } from "lucide-react-native";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import { appName } from "./brand";
import { T, Btn, Row, OptionField, Field, Card, useTheme, Toggle } from "./ui";
import { Calendar } from "./calendar";
import { Kickoff } from "./kickoff";
import { colors } from "./draw";
import {
  backgroundChoices,
  fontLabel,
  fontScales,
  sizeById,
  sizes,
  templates,
  type Arrangement,
  type ContentMode,
  type Page as SheetPage,
  type SizeId,
  type TemplateId,
} from "./shareCore";
import { BrandIcon, brandColors } from "./brandIcons";
import { TeamSheet, TOKENS } from "./teamSheet";
import type { ExportTeam, TeamEdit } from "./exportModel";

export type SheetProps = {
  template: TemplateId;
  page: SheetPage;
  font: number;
  title: string;
  meta: string[];
  footer: string;
  showBrand: boolean;
  background: string;
  arrangement: Arrangement;
  pageIndex: number;
  pageCount: number;
};

const SOCIALS: { id: string; label: string; glyph?: string }[] = [
  { id: "whatsapp", label: "WhatsApp", glyph: "whatsapp" },
  { id: "whatsappStatus", label: "WA Status", glyph: "whatsapp" },
  { id: "instagram", label: "Instagram", glyph: "instagram" },
  { id: "snapchat", label: "Snapchat", glyph: "snapchat" },
  { id: "x", label: "X", glyph: "x" },
  { id: "facebook", label: "Facebook", glyph: "facebook" },
  { id: "telegram", label: "Telegram", glyph: "telegram" },
  { id: "more", label: "More apps" },
];

export function ExportPreview({ sheet, sizeId, pageCount, animKey }: {
  sheet: SheetProps;
  sizeId: SizeId;
  pageCount: number;
  animKey: string;
}) {
  const c = useTheme();
  const reduced = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const page = sheet.page;
  const previewScale = Math.min(
    Math.min(380, width - 32) / page.width,
    Math.min(430, height * 0.42) / page.height,
  );
  const previewW = Math.round(page.width * previewScale),
    previewH = Math.round(page.height * previewScale);
  return (
    <View style={{ alignItems: "center", gap: 6 }}>
      <Animated.View
        key={animKey}
        entering={reduced ? undefined : FadeIn.duration(280)}
        style={{ width: previewW, height: previewH, borderRadius: 16, overflow: "hidden", backgroundColor: c.bg }}
      >
        <View style={{ width: previewW, height: previewH, transform: [{ scale: previewScale }], transformOrigin: "top left" }}>
          <TeamSheet {...sheet} />
        </View>
      </Animated.View>
      <T size={12} color={c.muted}>
        {sizeById(sizeId).label} · {pageCount} page{pageCount > 1 ? "s" : ""}
        {pageCount > 1 ? " — share sends page 1, the rest save to your gallery" : ""}
      </T>
    </View>
  );
}

export function TemplatePicker({ value, onChange }: {
  value: TemplateId;
  onChange: (t: TemplateId) => void;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T bold>Template</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 4 }}>
        {templates.map((t) => {
          const active = t === value;
          return (
            <Pressable
              key={t}
              accessibilityRole="radio"
              accessibilityLabel={t}
              aria-checked={active}
              accessibilityState={{ checked: active }}
              onPress={() => onChange(t)}
              style={({ pressed }) => ({ width: 96, opacity: pressed ? 0.7 : 1, gap: 5 })}
            >
              <LinearGradient
                colors={TOKENS[t].bg}
                style={{
                  height: 68,
                  borderRadius: 10,
                  borderWidth: active ? 3 : 1,
                  borderColor: active ? c.brand : c.line,
                  padding: 8,
                  gap: 5,
                  justifyContent: "flex-end",
                }}
              >
                {active && (
                  <View style={{ position: "absolute", top: 5, right: 5, padding: 2, borderRadius: 10, backgroundColor: c.brand }}>
                    <Check size={14} color={c.onBrand} />
                  </View>
                )}
                <View style={{ height: 5, width: "70%", borderRadius: 3, backgroundColor: TOKENS[t].ink, opacity: 0.85 }} />
                <View style={{ height: 4, width: "92%", borderRadius: 2, backgroundColor: TOKENS[t].ink, opacity: 0.4 }} />
                <View style={{ height: 4, width: "55%", borderRadius: 2, backgroundColor: TOKENS[t].ink, opacity: 0.4 }} />
              </LinearGradient>
              <T size={13} bold={active} color={active ? c.brand : c.ink}>
                {t}
              </T>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

export function SizePicker({ value, onChange }: {
  value: SizeId;
  onChange: (id: SizeId) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <T bold>Image size</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 4 }}>
        {sizes.map((sz) => (
          <Btn
            key={sz.id}
            label={sz.label}
            primary={sz.id === value}
            onPress={() => onChange(sz.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}

export function ContentPicker({ mode, onMode, allTeams, selected, onSelectAll, onToggle }: {
  mode: ContentMode;
  onMode: (m: ContentMode) => void;
  allTeams: ExportTeam[];
  selected: number[];
  onSelectAll: () => void;
  onToggle: (i: number) => void;
}) {
  return (
    <View style={{ gap: 8 }}>
      <OptionField
        label="Share"
        items={["Teams", "Fixtures", "Results", "Standings", "Winners"]}
        value={mode}
        set={(m) => onMode(m as ContentMode)}
      />
      {mode === "Teams" && (
        <Row wrap>
          <Btn
            label="All teams"
            primary={selected.length === allTeams.length}
            onPress={onSelectAll}
          />
          {allTeams.map((t, i) => (
            <Btn
              key={i}
              label={t.name}
              primary={selected.includes(i)}
              onPress={() => onToggle(i)}
            />
          ))}
        </Row>
      )}
    </View>
  );
}

export function SocialShareRow({ busy, onSocial }: {
  busy: boolean;
  onSocial: (id: string) => void;
}) {
  const c = useTheme();
  return (
    <View style={{ gap: 8 }}>
      <T bold>Share via</T>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 4 }}>
        {SOCIALS.map((s2) => (
          <Pressable
            key={s2.id}
            accessibilityRole="button"
            accessibilityLabel={s2.label}
            disabled={busy}
            onPress={() => onSocial(s2.id)}
            style={({ pressed }) => ({ alignItems: "center", gap: 5, width: 68, opacity: pressed ? 0.6 : 1 })}
          >
            <View
              style={{
                width: 56,
                height: 56,
                borderRadius: 28,
                backgroundColor: s2.glyph === "snapchat" ? brandColors.snapchat : s2.glyph ? brandColors[s2.glyph] : c.soft,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {s2.glyph ? (
                <BrandIcon id={s2.glyph} size={27} color={s2.glyph === "snapchat" ? "#111" : "#fff"} />
              ) : (
                <Share2 size={26} color={c.brand} />
              )}
            </View>
            <T size={11}>{s2.label}</T>
          </Pressable>
        ))}
      </ScrollView>
      <T size={12} color={c.muted}>
        Instagram Stories, Snapchat and WhatsApp Status cannot receive images from other apps, so ShufflePlay saves
        the image to your gallery and opens the app for you to attach it. Facebook and More apps open your device&apos;s
        share sheet. Nothing is ever posted without you.
      </T>
    </View>
  );
}

export function MatchDetailsCard({ title, onTitle, matchDate, onMatchDate, matchTime, onMatchTime, venue, onVenue, footer, onFooter }: {
  title: string;
  onTitle: (v: string) => void;
  matchDate: string;
  onMatchDate: (v: string) => void;
  matchTime: string;
  onMatchTime: (v: string) => void;
  venue: string;
  onVenue: (v: string) => void;
  footer: string;
  onFooter: (v: string) => void;
}) {
  return (
    <Card>
      <T bold size={18}>Match details</T>
      <T bold>Event title</T>
      <Field placeholder="Event title" value={title} onChangeText={onTitle} />
      <Calendar value={matchDate} set={onMatchDate} />
      <Kickoff value={matchTime} set={onMatchTime} />
      <T bold>Venue</T>
      <Field placeholder="Venue" value={venue} onChangeText={onVenue} />
      <T bold>Footer</T>
      <Field placeholder="Custom footer message (optional)" value={footer} onChangeText={onFooter} />
    </Card>
  );
}

function ToggleRow({ label, value, onChange }: {
  label: string;
  value: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <Row>
      <T flex>{label}</T>
      <Toggle accessibilityLabel={label} value={value} onValueChange={onChange} />
    </Row>
  );
}

export function SheetAppearanceCard(props: {
  showDate: boolean; onShowDate: (v: boolean) => void;
  numbering: boolean; onNumbering: (v: boolean) => void;
  captains: boolean; onCaptains: (v: boolean) => void;
  branding: boolean; onBranding: (v: boolean) => void;
  fontScale: number; onFontScale: (v: number) => void;
  arrangement: Arrangement; onArrangement: (v: Arrangement) => void;
  background: string; onBackground: (v: string) => void;
  showTeamEdits: boolean;
  editTeams: boolean; onEditTeams: (v: boolean) => void;
  allTeams: ExportTeam[];
  teamEdits: Record<number, TeamEdit>;
  onTeamEdit: (i: number, edit: TeamEdit) => void;
}) {
  const c = useTheme();
  const { showTeamEdits, editTeams, allTeams, teamEdits } = props;
  return (
    <Card style={{ gap: 16 }}>
      <T bold size={18}>Sheet appearance</T>
      <ToggleRow label="Show date" value={props.showDate} onChange={props.onShowDate} />
      <ToggleRow label="Player numbering" value={props.numbering} onChange={props.onNumbering} />
      <ToggleRow label="Captain indicators" value={props.captains} onChange={props.onCaptains} />
      <ToggleRow label={`ShufflePlay branding ("Made with ${appName}")`} value={props.branding} onChange={props.onBranding} />
      <OptionField
        label="Text size"
        items={[...fontScales.map(fontLabel)]}
        value={fontLabel(props.fontScale)}
        set={(label) => {
          const v = fontScales[fontScales.findIndex((s3) => fontLabel(s3) === label)] ?? 1;
          props.onFontScale(v);
        }}
      />
      <OptionField
        label="Team arrangement"
        items={["Grid", "List"]}
        value={props.arrangement}
        set={(v) => props.onArrangement(v as Arrangement)}
      />
      <T bold>Background colour</T>
      <Row wrap>
        {backgroundChoices.map((b) => {
          const active = props.background === b.value;
          return (
            <Pressable
              key={b.label}
              accessibilityRole="button"
              accessibilityLabel={b.label}
              accessibilityState={{ selected: active }}
              onPress={() => props.onBackground(b.value)}
              style={({ pressed }) => ({
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: b.value || c.card,
                borderWidth: active ? 3 : 1,
                borderColor: active ? c.brand : c.line,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.6 : 1,
              })}
            >
              {active ? (
                <Check
                  size={18}
                  color={!b.value || b.value === "#ffffff" || b.value === "#f1e6cf" ? c.brand : "#fff"}
                />
              ) : (
                !b.value && <T size={9}>Auto</T>
              )}
            </Pressable>
          );
        })}
      </Row>
      {showTeamEdits && (
        <>
          <Btn label={editTeams ? "Hide team names & colours" : "Team names & colours"} onPress={() => props.onEditTeams(!editTeams)} />
          {editTeams &&
            allTeams.map((t, i) => {
              const edit = teamEdits[i];
              return (
                <View key={i} style={{ gap: 6 }}>
                  <Field
                    placeholder={t.name}
                    value={edit?.name ?? t.name}
                    onChangeText={(v) =>
                      props.onTeamEdit(i, { name: v, color: teamEdits[i]?.color ?? t.color })
                    }
                  />
                  <Row wrap>
                    {colors.map((col) => {
                      const active = (edit?.color ?? t.color) === col;
                      return (
                        <Pressable
                          key={col}
                          accessibilityLabel={`${t.name} ${col}`}
                          onPress={() =>
                            props.onTeamEdit(i, { name: teamEdits[i]?.name ?? t.name, color: col })
                          }
                          style={{
                            width: 34,
                            height: 34,
                            borderRadius: 17,
                            backgroundColor: col,
                            borderWidth: active ? 3 : 0,
                            borderColor: c.ink,
                          }}
                        />
                      );
                    })}
                  </Row>
                </View>
              );
            })}
        </>
      )}
    </Card>
  );
}

/** Off-screen full-resolution sheets used only for capture. */
export function CaptureSheets({ pages, refs, sheetProps }: {
  pages: SheetPage[];
  refs: { current: (ComponentRef<typeof View> | null)[] };
  sheetProps: (p: SheetPage, i: number) => SheetProps;
}) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", left: -10000, top: 0 }}>
      {pages.map((p, i) => (
        <View
          key={i}
          collapsable={false}
          ref={(el: ComponentRef<typeof View> | null) => {
            refs.current[i] = el;
          }}
          style={{ width: p.width, height: p.height }}
        >
          <TeamSheet {...sheetProps(p, i)} />
        </View>
      ))}
    </View>
  );
}
