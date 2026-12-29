import { appName } from "./brand";
import { useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  useWindowDimensions,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { setStringAsync } from "expo-clipboard";
import { Share2, ImageDown, FileText, Copy, Check } from "lucide-react-native";
import * as Haptics from "expo-haptics";
import Animated, { FadeIn, useReducedMotion } from "react-native-reanimated";
import DateTimePicker from "@react-native-community/datetimepicker";
import { T, Sheet, Btn, Row, OptionField, Field, Card, useTheme, Toggle } from "./ui";
import { useApp, notice } from "./state";
import { Calendar } from "./calendar";
import { colors, isFinalized, type Session } from "./draw";
import { schedule, key } from "./games";
import {
  APP_LINKS,
  backgroundChoices,
  competitionBlocks,
  fontLabel,
  fontScales,
  formatMatchDateTime,
  formatMatchTime,
  formatText,
  layout,
  playerLine,
  sizeById,
  sizes,
  templateByName,
  templates,
  telegramLink,
  whatsAppAppLink,
  whatsAppTextLink,
  xLink,
  type Block,
  type ContentMode,
  type SizeId,
  type TemplateId,
} from "./shareCore";
import { captureImage, cleanupFile, saveImageFile, shareImageFile, sharePdf } from "./files";
import { BrandIcon, brandColors } from "./brandIcons";
import { TeamSheet, TOKENS } from "./teamSheet";

export { templates };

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

const CAPTURE_WAIT_MS = 90;
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function Export({ s, close }: { s: Session; close: () => void }) {
  const { data, patch } = useApp(),
    prefs = data.prefs,
    c = useTheme(),
    reduced = useReducedMotion();
  const [template, setTemplate] = useState<TemplateId>(templateByName(prefs.template));
  const [sizeId, setSizeId] = useState<SizeId>(sizeById(prefs.exportSize).id);
  const [mode, setMode] = useState<ContentMode>("Teams");
  const [title, setTitle] = useState(s.title);
  const [venue, setVenue] = useState(prefs.venue);
  const [footer, setFooter] = useState(prefs.footer);
  const [matchDate, setMatchDate] = useState(s.matchDate ?? data.matchDate ?? "");
  const [matchTime, setMatchTime] = useState(prefs.matchTime);
  const [showTime, setShowTime] = useState(false);
  const [numbering, setNumbering] = useState(prefs.numbering);
  const [captains, setCaptains] = useState(prefs.captains);
  const [showDate, setShowDate] = useState(prefs.date);
  const [branding, setBranding] = useState(prefs.branding);
  const [fontScale, setFontScale] = useState(prefs.fontScale);
  const [arrangement, setArrangement] = useState<"Grid" | "List">(prefs.arrangement === "List" ? "List" : "Grid");
  const [background, setBackground] = useState(prefs.background);
  const [busy, setBusy] = useState("");
  const [captureOn, setCaptureOn] = useState(false);
  const [editTeams, setEditTeams] = useState(false);
  const [teamEdits, setTeamEdits] = useState<Record<number, { name: string; color: string }>>({});
  const refs = useRef<(React.ComponentRef<typeof View> | null)[]>([]);

  const allTeams = useMemo(
    () => [
      ...s.teams,
      ...(s.bench.length
        ? [{ name: "Substitutes — playing order", color: "#64748b", players: s.bench, captain: undefined as string | undefined }]
        : []),
    ],
    [s],
  );
  const subsIndex = s.bench.length ? allTeams.length - 1 : -1;
  // A finalized draw exports exactly as accepted: no name/colour overrides.
  const lockedExport = isFinalized(s);
  const [selected, setSelected] = useState<number[]>(() =>
    allTeams.map((_, i) => i).filter((i) => i !== subsIndex || prefs.subs),
  );

  function persist(partial: Partial<typeof prefs>) {
    patch({ prefs: { ...prefs, ...partial } });
  }
  function toggleTeam(i: number) {
    setSelected((prev) => {
      const next = prev.includes(i) ? prev.filter((x) => x !== i) : [...prev, i].sort((a, b) => a - b);
      return next.length ? next : prev;
    });
  }

  const comp = useMemo(() => {
    const competition = s.competition ?? { format: "Round robin", scores: {} };
    const r = schedule(s.teams.length, competition);
    const games = r.games.map((g) => ({ ...g, score: competition.scores[key(g)] as [number, number] | undefined }));
    let jointWinners: string[] | undefined;
    if (r.table && r.winner === undefined && games.length && games.every((g) => g.score)) {
      const top = r.table[0];
      jointWinners = r.table
        .filter((t) => t.points === top.points && t.gd === top.gd && t.gf === top.gf)
        .map((t) => s.teams[t.i].name);
      if (jointWinners.length < 2) jointWinners = undefined;
    }
    return { names: s.teams.map((t) => t.name), games, table: r.table, winner: r.winner, jointWinners };
  }, [s]);

  const blocks: Block[] = useMemo(() => {
    if (mode !== "Teams") return competitionBlocks(mode, comp);
    return allTeams
      .map((t, i) => ({ t, i }))
      .filter(({ i }) => selected.includes(i))
      .map(({ t, i }) => {
        const edit = lockedExport ? undefined : teamEdits[i];
        return {
          name: edit?.name ?? t.name,
          color: edit?.color ?? t.color,
          lines: t.players.map((p, j) =>
            playerLine(p.name, j + 1, {
              // Substitute order stays numbered even if numbering is off.
              numbering: i === subsIndex ? true : numbering,
              captain: captains && p.id === t.captain,
            }),
          ),
        };
      });
  }, [mode, comp, allTeams, selected, teamEdits, numbering, captains, subsIndex, lockedExport]);

  const { pages, font } = useMemo(
    () => layout(blocks, sizeId, fontScale, arrangement),
    [blocks, sizeId, fontScale, arrangement],
  );
  const page = pages[0];

  const dateTimeLabel = formatMatchDateTime(showDate ? matchDate : "", matchTime);
  const meta = [dateTimeLabel, venue.trim()].filter(Boolean);
  const footerText = [footer.trim(), branding ? `Made with ${appName}` : ""].filter(Boolean).join(" · ");
  const message = formatText(blocks, { title: title || "Matchday", meta, footer: footerText });

  // -------------------------------------------------------------- capture
  async function captureAll() {
    setCaptureOn(true);
    await wait(CAPTURE_WAIT_MS);
    await wait(CAPTURE_WAIT_MS);
    const uris: string[] = [];
    try {
      for (let i = 0; i < pages.length; i++) {
        const ref = refs.current[i];
        if (!ref) throw Error("Preview not ready — try again.");
        uris.push(await captureImage(ref, pages[i].width, pages[i].height));
      }
      return uris;
    } finally {
      setCaptureOn(false);
      refs.current = [];
    }
  }
  function haptic(ok: boolean) {
    if (!prefs.haptics) return;
    if (ok) Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    else Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
  }
  async function run(label: string, fn: () => Promise<void>) {
    if (busy) return;
    setBusy(label);
    try {
      await fn();
      haptic(true);
    } catch (e) {
      haptic(false);
      notice(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  }
  const savedPagesNote = (n: number) => `Saved ${n} page${n > 1 ? "s" : ""} to your ${Platform.OS === "web" ? "downloads" : "photos"}.`;
  async function saveAll(uris: string[]) {
    for (let i = 0; i < uris.length; i++) await saveImageFile(uris[i], `teams${uris.length > 1 ? `-${i + 1}` : ""}.png`);
  }

  function sharePng() {
    run("Preparing image…", async () => {
      const uris = await captureAll();
      try {
        await shareImageFile(uris[0]);
        if (uris.length > 1) {
          await saveAll(uris.slice(1));
          notice(`Page 1 shared. The other ${uris.length - 1} pages were saved to your ${Platform.OS === "web" ? "downloads" : "photos"}.`);
        }
      } finally {
        uris.forEach(cleanupFile);
      }
    });
  }
  function savePng() {
    run("Saving image…", async () => {
      const uris = await captureAll();
      try {
        await saveAll(uris);
        notice(savedPagesNote(uris.length));
      } finally {
        uris.forEach(cleanupFile);
      }
    });
  }
  function exportPdf() {
    run("Preparing PDF…", async () => {
      const uris = await captureAll();
      try {
        await sharePdf(uris, page.width, page.height);
      } finally {
        uris.forEach(cleanupFile);
      }
    });
  }
  async function tryOpen(urls: string[]) {
    for (const u of urls) {
      try {
        await Linking.openURL(u);
        return true;
      } catch {
        /* try the next fallback */
      }
    }
    return false;
  }
  function social(id: string) {
    run("Preparing image…", async () => {
      const uris = await captureAll();
      try {
        if (id === "more" || id === "facebook") {
          await shareImageFile(uris[0]);
          if (uris.length > 1) {
            await saveAll(uris.slice(1));
            notice(savedPagesNote(uris.length - 1));
          }
          return;
        }
        // Apps that cannot receive an image from another app: save it first,
        // then open the app so the user can attach it. Never post for them.
        await saveAll(uris);
        const saved = savedPagesNote(uris.length);
        if (id === "whatsapp") {
          await tryOpen([whatsAppAppLink(message), whatsAppTextLink(message), APP_LINKS.whatsapp]);
          notice(`${saved} Attach it in WhatsApp with the \u{1F4CE} button.`);
        } else if (id === "whatsappStatus") {
          await tryOpen([APP_LINKS.whatsapp]);
          notice(`${saved} In WhatsApp open Status \u2192 My Status and choose the saved image. Tip: Story size fits best.`);
        } else if (id === "instagram") {
          const opened = await tryOpen([APP_LINKS.instagram]);
          notice(
            opened
              ? `${saved} In Instagram open Stories and choose it from your gallery.`
              : `${saved} Instagram isn't available — install it, then post the saved image as a Story.`,
          );
        } else if (id === "snapchat") {
          const opened = await tryOpen([APP_LINKS.snapchat]);
          notice(
            opened
              ? `${saved} In Snapchat open Memories/Camera Roll and add the saved image to your Story.`
              : `${saved} Snapchat isn't available — install it, then add the saved image from your Camera Roll.`,
          );
        } else if (id === "x") {
          await tryOpen([xLink(message)]);
          notice(`${saved} Attach the saved image to your post.`);
        } else if (id === "telegram") {
          await tryOpen([telegramLink(message)]);
          notice(`${saved} Attach the saved image to your Telegram message.`);
        }
      } finally {
        uris.forEach(cleanupFile);
      }
    });
  }
  function copyText() {
    run("Copying…", async () => {
      await setStringAsync(message);
      notice("Copied — paste it into WhatsApp or any chat.");
    });
  }
  function shareText() {
    run("Preparing text…", async () => {
      const { Share } = await import("react-native");
      await Share.share({ message });
    });
  }

  // ---------------------------------------------------------------- preview
  const { width, height } = useWindowDimensions();
  const previewScale = Math.min(
    Math.min(380, width - 32) / page.width,
    Math.min(430, height * 0.42) / page.height,
  );
  const previewW = Math.round(page.width * previewScale),
    previewH = Math.round(page.height * previewScale);
  const sheetProps = (p: (typeof pages)[number], i: number) => ({
    template,
    page: p,
    font,
    title: title || "Matchday",
    meta,
    footer: footer.trim(),
    showBrand: branding,
    background,
    arrangement,
    pageIndex: i,
    pageCount: pages.length,
  });

  const toggleRow = (label: string, value: boolean, set: (v: boolean) => void, persistKey?: string) => (
    <Row>
      <T flex>{label}</T>
      <Toggle
        accessibilityLabel={label}
        value={value}
        onValueChange={(v) => {
          set(v);
          if (persistKey) persist({ [persistKey]: v } as Partial<typeof prefs>);
        }}
      />
    </Row>
  );

  return (
    <Sheet
      title="Share teams"
      close={close}
      footer={
        <View style={{ gap: 8 }}>
          {!!busy && (
            <Row>
              <ActivityIndicator color={c.brand} />
              <T color={c.muted}>{busy}</T>
            </Row>
          )}
          <Row>
            <Btn flex primary icon={Share2} disabled={!!busy} label="Share PNG" onPress={sharePng} />
            <Btn flex icon={ImageDown} disabled={!!busy} label="Save PNG" onPress={savePng} />
          </Row>
        </View>
      }
    >
      {/* Live preview */}
      <View style={{ alignItems: "center", gap: 6 }}>
        <Animated.View
          key={template + sizeId + mode}
          entering={reduced ? undefined : FadeIn.duration(280)}
          style={{ width: previewW, height: previewH, borderRadius: 16, overflow: "hidden", backgroundColor: c.bg }}
        >
          <View style={{ width: previewW, height: previewH, transform: [{ scale: previewScale }], transformOrigin: "top left" }}>
            <TeamSheet {...sheetProps(page, 0)} />
          </View>
        </Animated.View>
        <T size={12} color={c.muted}>
          {sizeById(sizeId).label} · {pages.length} page{pages.length > 1 ? "s" : ""}
          {pages.length > 1 ? " — share sends page 1, the rest save to your gallery" : ""}
        </T>
      </View>

      {/* Templates */}
      <View style={{ gap: 8 }}>
        <T bold>Template</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 4 }}>
          {templates.map((t) => {
            const active = t === template;
            return (
              <Pressable
                key={t}
                accessibilityRole="button"
                accessibilityLabel={t}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setTemplate(t);
                  persist({ template: t });
                }}
                style={({ pressed }) => ({ width: 96, opacity: pressed ? 0.7 : 1, gap: 5 })}
              >
                <LinearGradient
                  colors={TOKENS[t].bg}
                  style={{
                    height: 64,
                    borderRadius: 12,
                    borderWidth: active ? 3 : 1,
                    borderColor: active ? c.brand : c.line,
                    padding: 8,
                    gap: 5,
                    justifyContent: "flex-end",
                  }}
                >
                  <View style={{ height: 5, width: "70%", borderRadius: 3, backgroundColor: TOKENS[t].ink, opacity: 0.85 }} />
                  <View style={{ height: 4, width: "92%", borderRadius: 2, backgroundColor: TOKENS[t].ink, opacity: 0.4 }} />
                  <View style={{ height: 4, width: "55%", borderRadius: 2, backgroundColor: TOKENS[t].ink, opacity: 0.4 }} />
                </LinearGradient>
                <T size={12} bold={active} color={active ? c.brand : c.ink}>
                  {t}
                </T>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Size */}
      <View style={{ gap: 8 }}>
        <T bold>Image size</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 4 }}>
          {sizes.map((sz) => (
            <Btn
              key={sz.id}
              label={sz.label}
              primary={sz.id === sizeId}
              onPress={() => {
                setSizeId(sz.id);
                persist({ exportSize: sz.id });
              }}
            />
          ))}
        </ScrollView>
      </View>

      {/* Content */}
      <View style={{ gap: 8 }}>
        <OptionField
          label="Share"
          items={["Teams", "Fixtures", "Results", "Standings", "Winners"]}
          value={mode}
          set={(m) => setMode(m as ContentMode)}
        />
        {mode === "Teams" && (
          <Row wrap>
            <Btn
              label="All teams"
              primary={selected.length === allTeams.length}
              onPress={() => setSelected(allTeams.map((_, i) => i))}
            />
            {allTeams.map((t, i) => (
              <Btn
                key={i}
                label={t.name}
                primary={selected.includes(i)}
                onPress={() => {
                  toggleTeam(i);
                  if (i === subsIndex) persist({ subs: !selected.includes(i) });
                }}
              />
            ))}
          </Row>
        )}
      </View>

      {/* Social */}
      <View style={{ gap: 8 }}>
        <T bold>Share via</T>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, paddingRight: 4 }}>
          {SOCIALS.map((s2) => (
            <Pressable
              key={s2.id}
              accessibilityRole="button"
              accessibilityLabel={s2.label}
              disabled={!!busy}
              onPress={() => social(s2.id)}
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

      {/* Details + customisation */}
      <Card>
        <T bold size={18}>
          Match details
        </T>
        <T bold>Event title</T>
        <Field placeholder="Event title" value={title} onChangeText={setTitle} />
        <Calendar value={matchDate} set={setMatchDate} />
        {Platform.OS === "web" ? (
          <Field
            placeholder="Kick-off time (HH:mm)"
            value={matchTime}
            onChangeText={(v) => {
              setMatchTime(v);
              if (/^\d{1,2}:\d{2}$/.test(v)) persist({ matchTime: v });
            }}
          />
        ) : (
          <>
            <Btn
              label={matchTime ? `Kick-off · ${formatMatchTime(matchTime)}` : "Add kick-off time"}
              onPress={() => setShowTime(!showTime)}
            />
            {showTime && (
              <>
                <DateTimePicker
                  mode="time"
                  value={(() => {
                    const d = new Date();
                    const [h2, m2] = matchTime.split(":").map(Number);
                    if (Number.isFinite(h2)) d.setHours(h2, m2 || 0, 0, 0);
                    else d.setHours(15, 0, 0, 0);
                    return d;
                  })()}
                  onChange={(_, date) => {
                    if (!date) return;
                    const v = `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
                    setMatchTime(v);
                    persist({ matchTime: v });
                    if (Platform.OS === "android") setShowTime(false);
                  }}
                />
                {Platform.OS === "ios" && <Btn primary label="Done" onPress={() => setShowTime(false)} />}
              </>
            )}
          </>
        )}
        <T bold>Venue</T>
        <Field
          placeholder="Venue"
          value={venue}
          onChangeText={(v) => {
            setVenue(v);
            persist({ venue: v });
          }}
        />
        <T bold>Footer</T>
        <Field
          placeholder="Custom footer message (optional)"
          value={footer}
          onChangeText={(v) => {
            setFooter(v);
            persist({ footer: v });
          }}
        />
      </Card>
      <Card style={{ gap: 16 }}>
        <T bold size={18}>Sheet appearance</T>
        {toggleRow("Show date", showDate, setShowDate, "date")}
        {toggleRow("Player numbering", numbering, setNumbering, "numbering")}
        {toggleRow("Captain indicators", captains, setCaptains, "captains")}
        {toggleRow(`ShufflePlay branding ("Made with ${appName}")`, branding, setBranding, "branding")}
        <OptionField
          label="Text size"
          items={[...fontScales.map(fontLabel)]}
          value={fontLabel(fontScale)}
          set={(label) => {
            const v = fontScales[fontScales.findIndex((s3) => fontLabel(s3) === label)] ?? 1;
            setFontScale(v);
            persist({ fontScale: v });
          }}
        />
        <OptionField
          label="Team arrangement"
          items={["Grid", "List"]}
          value={arrangement}
          set={(v) => {
            const a = v as "Grid" | "List";
            setArrangement(a);
            persist({ arrangement: a });
          }}
        />
        <T bold>Background colour</T>
        <Row wrap>
          {backgroundChoices.map((b) => {
            const active = background === b.value;
            return (
              <Pressable
                key={b.label}
                accessibilityRole="button"
                accessibilityLabel={b.label}
                accessibilityState={{ selected: active }}
                onPress={() => {
                  setBackground(b.value);
                  persist({ background: b.value });
                }}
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
        {mode === "Teams" && !lockedExport && (
          <>
            <Btn label={editTeams ? "Hide team names & colours" : "Team names & colours"} onPress={() => setEditTeams(!editTeams)} />
            {editTeams &&
              allTeams.map((t, i) => {
                const edit = teamEdits[i];
                return (
                  <View key={i} style={{ gap: 6 }}>
                    <Field
                      placeholder={t.name}
                      value={edit?.name ?? t.name}
                      onChangeText={(v) =>
                        setTeamEdits((prev) => ({ ...prev, [i]: { name: v, color: prev[i]?.color ?? t.color } }))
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
                              setTeamEdits((prev) => ({ ...prev, [i]: { name: prev[i]?.name ?? t.name, color: col } }))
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

      {/* Actions */}
      <Btn icon={FileText} disabled={!!busy} label="Export PDF" onPress={exportPdf} />
      <Row>
        <Btn flex icon={Copy} disabled={!!busy} label="Copy text" onPress={copyText} />
        <Btn flex disabled={!!busy} label="Share text" onPress={shareText} />
      </Row>
      <T size={12} color={c.muted}>
        Text is formatted for WhatsApp: *bold* team names, one player per line. Exports stay on this device.
      </T>

      {/* Off-screen full-resolution sheets used only for capture */}
      {captureOn && (
        <View pointerEvents="none" style={{ position: "absolute", left: -10000, top: 0 }}>
          {pages.map((p, i) => (
            <View
              key={i}
              collapsable={false}
              ref={(el: React.ComponentRef<typeof View> | null) => {
                refs.current[i] = el;
              }}
              style={{ width: p.width, height: p.height }}
            >
              <TeamSheet {...sheetProps(p, i)} />
            </View>
          ))}
        </View>
      )}
    </Sheet>
  );
}
