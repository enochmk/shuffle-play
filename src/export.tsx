import { appName } from "./brand";
import { useMemo, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import { ImageDown, Share2 } from "lucide-react-native";
import { T, Sheet, Btn, Row, useTheme } from "./ui";
import { useApp } from "./state";
import { isFinalized, type Session } from "./draw";
import {
  formatMatchDateTime,
  formatText,
  layout,
  sizeById,
  templateByName,
  templates,
  type Arrangement,
  type ContentMode,
  type SizeId,
  type TemplateId,
} from "./shareCore";
import { blocksFor, competitionFor, teamsWithBench, type TeamEdit } from "./exportModel";
import { useExportActions } from "./exportActions";
import {
  CaptureSheets,
  ContentPicker,
  ExportPreview,
  MatchDetailsCard,
  SheetAppearanceCard,
  SizePicker,
  SocialShareRow,
  TemplatePicker,
  type SheetProps,
} from "./exportSections";

export { templates };

/**
 * Share-teams sheet. State and wiring only — the exportable model lives in
 * exportModel.ts, capture/share actions in exportActions.ts, and the form
 * sections in exportSections.tsx.
 */
export function Export({ s, close }: { s: Session; close: () => void }) {
  const { data, patch } = useApp(),
    prefs = data.prefs,
    c = useTheme();
  const [template, setTemplate] = useState<TemplateId>(templateByName(prefs.template));
  const [sizeId, setSizeId] = useState<SizeId>(sizeById(prefs.exportSize).id);
  const [mode, setMode] = useState<ContentMode>("Teams");
  const [title, setTitle] = useState(s.title);
  const [venue, setVenue] = useState(prefs.venue);
  const [footer, setFooter] = useState(prefs.footer);
  const [matchDate, setMatchDate] = useState(s.matchDate ?? data.matchDate ?? "");
  const [matchTime, setMatchTime] = useState(prefs.matchTime);
  const [numbering, setNumbering] = useState(prefs.numbering);
  const [captains, setCaptains] = useState(prefs.captains);
  const [showDate, setShowDate] = useState(prefs.date);
  const [branding, setBranding] = useState(prefs.branding);
  const [fontScale, setFontScale] = useState(prefs.fontScale);
  const [arrangement, setArrangement] = useState<Arrangement>(prefs.arrangement === "List" ? "List" : "Grid");
  const [background, setBackground] = useState(prefs.background);
  const [editTeams, setEditTeams] = useState(false);
  const [teamEdits, setTeamEdits] = useState<Record<number, TeamEdit>>({});

  const allTeams = useMemo(() => teamsWithBench(s), [s]);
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
    if (i === subsIndex) persist({ subs: !selected.includes(i) });
  }
  function togglePref(key: "date" | "numbering" | "captains" | "branding", v: boolean, set: (v: boolean) => void) {
    set(v);
    persist({ [key]: v });
  }

  const comp = useMemo(() => competitionFor(s), [s]);
  const blocks = useMemo(
    () => blocksFor({ s, mode, comp, allTeams, selected, subsIndex, teamEdits, numbering, captains, lockedExport }),
    [mode, comp, s, allTeams, selected, teamEdits, numbering, captains, subsIndex, lockedExport],
  );
  const { pages, font } = useMemo(
    () => layout(blocks, sizeId, fontScale, arrangement),
    [blocks, sizeId, fontScale, arrangement],
  );
  const page = pages[0];

  const dateTimeLabel = formatMatchDateTime(showDate ? matchDate : "", matchTime);
  const meta = [dateTimeLabel, venue.trim()].filter(Boolean);
  const footerText = [footer.trim(), branding ? `Made with ${appName}` : ""].filter(Boolean).join(" · ");
  const message = formatText(blocks, { title: title || "Matchday", meta, footer: footerText });

  const actions = useExportActions({ pages, message, hapticsEnabled: prefs.haptics });
  const { busy, captureOn, refs } = actions;

  const sheetProps = (p: (typeof pages)[number], i: number): SheetProps => ({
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
            <Btn flex primary icon={Share2} disabled={!!busy} label="Share PNG" onPress={actions.sharePng} />
            <Btn flex icon={ImageDown} disabled={!!busy} label="Save PNG" onPress={actions.savePng} />
          </Row>
        </View>
      }
    >
      <ExportPreview
        sheet={sheetProps(page, 0)}
        sizeId={sizeId}
        pageCount={pages.length}
        animKey={template + sizeId + mode}
      />
      <TemplatePicker value={template} onChange={(t) => { setTemplate(t); persist({ template: t }); }} />
      <SizePicker value={sizeId} onChange={(id) => { setSizeId(id); persist({ exportSize: id }); }} />
      <ContentPicker
        mode={mode}
        onMode={setMode}
        allTeams={allTeams}
        selected={selected}
        onSelectAll={() => setSelected(allTeams.map((_, i) => i))}
        onToggle={toggleTeam}
      />
      <SocialShareRow busy={!!busy} onSocial={actions.social} />
      <MatchDetailsCard
        title={title} onTitle={setTitle}
        matchDate={matchDate} onMatchDate={setMatchDate}
        matchTime={matchTime} onMatchTime={(v) => { setMatchTime(v); persist({ matchTime: v }); }}
        venue={venue} onVenue={(v) => { setVenue(v); persist({ venue: v }); }}
        footer={footer} onFooter={(v) => { setFooter(v); persist({ footer: v }); }}
      />
      <SheetAppearanceCard
        showDate={showDate} onShowDate={(v) => togglePref("date", v, setShowDate)}
        numbering={numbering} onNumbering={(v) => togglePref("numbering", v, setNumbering)}
        captains={captains} onCaptains={(v) => togglePref("captains", v, setCaptains)}
        branding={branding} onBranding={(v) => togglePref("branding", v, setBranding)}
        fontScale={fontScale} onFontScale={(v) => { setFontScale(v); persist({ fontScale: v }); }}
        arrangement={arrangement} onArrangement={(a) => { setArrangement(a); persist({ arrangement: a }); }}
        background={background} onBackground={(v) => { setBackground(v); persist({ background: v }); }}
        showTeamEdits={mode === "Teams" && !lockedExport}
        editTeams={editTeams} onEditTeams={setEditTeams}
        allTeams={allTeams}
        teamEdits={teamEdits}
        onTeamEdit={(i, edit) => setTeamEdits((prev) => ({ ...prev, [i]: edit }))}
      />
      <Row>
        <Btn flex disabled={!!busy} label="Export PDF" onPress={actions.exportPdf} />
        <Btn flex disabled={!!busy} label="Copy text" onPress={actions.copyText} />
        <Btn flex disabled={!!busy} label="Share text" onPress={actions.shareText} />
      </Row>
      <T size={12} color={c.muted}>
        Text is formatted for WhatsApp: *bold* team names, one player per line. Exports stay on this device.
      </T>
      {captureOn && <CaptureSheets pages={pages} refs={refs} sheetProps={sheetProps} />}
    </Sheet>
  );
}
