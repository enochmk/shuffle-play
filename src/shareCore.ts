// Pure helpers for the share/export experience: template + size catalogues,
// layout/pagination maths, WhatsApp-friendly text and social deep links.
// No React Native imports so this module can be unit-tested with plain Node.

export type SizeId = "Square" | "Portrait" | "Story" | "Landscape" | "Adaptive";
export type TemplateId =
  | "Classic"
  | "Football Pitch"
  | "Dark Mode"
  | "Minimal"
  | "Neon"
  | "Stadium"
  | "Glassmorphism"
  | "Matchday Poster";
export type ContentMode = "Teams" | "Fixtures" | "Results" | "Standings" | "Winners";
export type Arrangement = "Grid" | "List";

export const defaultTemplate: TemplateId = "Football Pitch";
export const templates: TemplateId[] = [
  "Classic",
  "Football Pitch",
  "Dark Mode",
  "Minimal",
  "Neon",
  "Stadium",
  "Glassmorphism",
  "Matchday Poster",
];

// Older saved settings/backups used short names ("Pitch", "Dark").
export function templateByName(value: string | undefined): TemplateId {
  if (value === "Pitch") return "Football Pitch";
  if (value === "Dark") return "Dark Mode";
  return (templates as string[]).includes(value ?? "") ? (value as TemplateId) : defaultTemplate;
}

export const sizes: { id: SizeId; label: string; w: number; h: number }[] = [
  { id: "Square", label: "Square · 1080×1080", w: 1080, h: 1080 },
  { id: "Portrait", label: "Portrait · 1080×1350", w: 1080, h: 1350 },
  { id: "Story", label: "Story/Status · 1080×1920", w: 1080, h: 1920 },
  { id: "Landscape", label: "Landscape · 1920×1080", w: 1920, h: 1080 },
  { id: "Adaptive", label: "Adaptive · fits all", w: 1080, h: 0 },
];
export const sizeById = (id: string | undefined) =>
  sizes.find((s) => s.id === id) ?? sizes[4];

export const fontScales = [0.85, 1, 1.15, 1.3] as const;
export const fontLabel = (scale: number) =>
  scale <= 0.85 ? "Small" : scale >= 1.3 ? "Extra large" : scale > 1 ? "Large" : "Medium";

export type Block = { name: string; color: string; lines: string[]; continued?: boolean };
export type Page = { blocks: Block[]; width: number; height: number };

// ---------------------------------------------------------------- layout
// All maths is done at export resolution (around 1080px wide) so the preview
// is a scaled copy of exactly what gets captured.
const HEADER_ROWS = 9; // title/meta/footer + page padding allowance, in line units
const BLOCK_PAD_ROWS = 2.2; // team header (jersey + name) + padding, in line units

export function columnsFor(width: number, teamCount: number, arrangement: Arrangement) {
  if (arrangement === "List" || teamCount <= 1) return 1;
  if (width >= 1600) return Math.min(3, teamCount);
  return Math.min(2, teamCount);
}

function rowsFor(b: Block) {
  return BLOCK_PAD_ROWS + b.lines.length;
}

// Visual height of the wrapped grid: blocks flow left-to-right, `cols` per
// row, and each row is as tall as its tallest block.
function visualRows(blocks: Block[], cols: number) {
  let total = 0;
  for (let i = 0; i < blocks.length; i += cols) {
    total += Math.max(...blocks.slice(i, i + cols).map(rowsFor));
  }
  return total;
}

// Largest font (from a short ladder) that keeps every block on one page when
// that is possible; never below the readable floor. When even the floor
// cannot fit everything, the caller paginates instead of shrinking further.
export function chooseFont(blocks: Block[], width: number, height: number, scale: number, arrangement: Arrangement) {
  const cols = columnsFor(width, blocks.length, arrangement);
  const maxColRows = visualRows(blocks, cols);
  const ladder = [44, 40, 36, 32, 28, 24, 20, 18];
  for (const base of ladder) {
    const font = Math.round(base * scale);
    if (font < 14 * scale) continue;
    const line = font * 1.38;
    const needed = line * (HEADER_ROWS + maxColRows) + 48;
    if (needed <= height) return font;
  }
  return Math.max(14, Math.round(18 * scale));
}

// Split blocks across fixed-size pages following the visual row model,
// splitting a team itself when one team alone fills a page. Every line
// always lands on exactly one page.
export function paginate(blocks: Block[], width: number, height: number, font: number, arrangement: Arrangement): Page[] {
  if (!blocks.length) return [{ blocks: [], width, height }];
  const cols = columnsFor(width, blocks.length, arrangement);
  const line = font * 1.38;
  const capacity = Math.max(4, Math.floor((height - 48) / line) - HEADER_ROWS);
  const pages: Page[] = [];
  let pageBlocks: Block[] = [];
  let usedRows = 0;
  let row: Block[] = [];
  let rowMax = 0;
  const flushPage = () => {
    if (pageBlocks.length) pages.push({ blocks: pageBlocks, width, height });
    pageBlocks = [];
    usedRows = 0;
  };
  const flushRow = () => {
    if (!row.length) return;
    if (usedRows + rowMax > capacity && pageBlocks.length) flushPage();
    pageBlocks.push(...row);
    usedRows += rowMax;
    row = [];
    rowMax = 0;
    if (usedRows >= capacity) flushPage();
  };
  const addWhole = (b: Block) => {
    if (row.length >= cols) flushRow();
    if (usedRows + Math.max(rowMax, rowsFor(b)) > capacity && (pageBlocks.length || row.length)) {
      flushRow();
      if (usedRows + rowsFor(b) > capacity) flushPage();
    }
    row.push(b);
    rowMax = Math.max(rowMax, rowsFor(b));
    if (row.length >= cols) flushRow();
  };
  for (const block of blocks) {
    if (rowsFor(block) <= capacity) {
      addWhole(block);
      continue;
    }
    // One team taller than a page: flow it in page-sized chunks.
    flushRow();
    flushPage();
    const chunk = Math.max(1, Math.floor(capacity - BLOCK_PAD_ROWS));
    let rest = [...block.lines];
    let first = true;
    while (rest.length > chunk) {
      pageBlocks.push({ ...block, lines: rest.slice(0, chunk), continued: !first });
      usedRows = BLOCK_PAD_ROWS + chunk;
      flushPage();
      rest = rest.slice(chunk);
      first = false;
    }
    if (rest.length) addWhole({ ...block, lines: rest, continued: !first });
  }
  flushRow();
  flushPage();
  return pages.length ? pages : [{ blocks: [], width, height }];
}

// Full layout for a size id: fixed sizes paginate; Adaptive grows the page
// (up to a sane capture ceiling, then paginates at a tall page height).
export function layout(blocks: Block[], sizeId: SizeId, scale: number, arrangement: Arrangement): { pages: Page[]; font: number } {
  const size = sizeById(sizeId);
  if (size.id === "Adaptive") {
    const font = Math.round(32 * scale);
    const line = font * 1.38;
    const cols = columnsFor(size.w, blocks.length, arrangement);
    const maxRows = Math.max(1, visualRows(blocks, cols));
    const needed = Math.round(line * (HEADER_ROWS + maxRows) + 48);
    const ceiling = 4096;
    if (needed <= ceiling) return { pages: [{ blocks, width: size.w, height: needed }], font };
    return { pages: paginate(blocks, size.w, 3000, font, arrangement), font };
  }
  const font = chooseFont(blocks, size.w, size.h, scale, arrangement);
  return { pages: paginate(blocks, size.w, size.h, font, arrangement), font };
}

// ---------------------------------------------------------------- text
export type CompetitionData = {
  names: string[];
  games: { a: number; b: number; round: number; score?: [number, number] }[];
  table?: { i: number; played: number; gd: number; points: number }[];
  winner?: number;
  jointWinners?: string[];
};

export function competitionBlocks(mode: ContentMode, comp: CompetitionData): Block[] {
  const name = (i: number) => comp.names[i] ?? `Team ${i + 1}`;
  if (mode === "Fixtures")
    return comp.games.length
      ? [{ name: "Fixtures", color: "#087451", lines: comp.games.map((g) => `R${g.round}: ${name(g.a)} vs ${name(g.b)}`) }]
      : [{ name: "Fixtures", color: "#087451", lines: ["No fixtures yet."] }];
  if (mode === "Results") {
    const played = comp.games.filter((g) => g.score);
    return [
      {
        name: "Results",
        color: "#087451",
        lines: played.length
          ? played.map((g) => `R${g.round}: ${name(g.a)} ${g.score![0]}–${g.score![1]} ${name(g.b)}`)
          : ["No results recorded yet."],
      },
    ];
  }
  if (mode === "Standings")
    return comp.table?.length
      ? [
          {
            name: "League standings",
            color: "#087451",
            lines: comp.table.map(
              (t, r) => `${r + 1}. ${name(t.i)} · P${t.played} · GD${t.gd > 0 ? "+" : ""}${t.gd} · ${t.points} pts`,
            ),
          },
        ]
      : [{ name: "League standings", color: "#087451", lines: ["No league table for this format."] }];
  if (mode === "Winners") {
    if (comp.winner !== undefined)
      return [{ name: "Tournament winners", color: "#cb8700", lines: [`🏆 ${name(comp.winner)}`] }];
    if (comp.jointWinners?.length)
      return [{ name: "Tournament winners", color: "#cb8700", lines: [`Joint first: ${comp.jointWinners.join(", ")}`] }];
    return [{ name: "Tournament winners", color: "#cb8700", lines: ["Not decided yet."] }];
  }
  return [];
}

export type TextOptions = {
  title: string;
  meta: string[]; // date/time/venue lines, pre-formatted
  footer: string;
};

// WhatsApp-friendly: *bold* team headers, plain numbered lines.
export function formatText(blocks: Block[], opts: TextOptions, linesFor?: ((b: Block) => string[])) {
  const parts: string[] = [];
  const head = [opts.title, ...opts.meta].filter(Boolean).join("\n");
  if (head) parts.push(head);
  for (const b of blocks) {
    const lines = linesFor ? linesFor(b) : b.lines;
    parts.push(`*${b.name}*${b.continued ? " (cont.)" : ""}\n${lines.join("\n")}`);
  }
  if (opts.footer) parts.push(opts.footer);
  return parts.filter(Boolean).join("\n\n");
}

export const playerLine = (name: string, n: number, opts: { numbering: boolean; captain: boolean }) =>
  (opts.numbering ? `${n}. ` : "") + name + (opts.captain ? " (C)" : "");

// ---------------------------------------------------------------- links
const enc = encodeURIComponent;
export const whatsAppTextLink = (text: string) => `https://api.whatsapp.com/send?text=${enc(text)}`;
export const whatsAppAppLink = (text: string) => `whatsapp://send?text=${enc(text)}`;
export const telegramLink = (text: string) => `https://t.me/share/url?url=&text=${enc(text)}`;
export const xLink = (text: string) => `https://twitter.com/intent/tweet?text=${enc(text)}`;
export const APP_LINKS = {
  whatsapp: "whatsapp://",
  whatsappStatus: "whatsapp://",
  instagram: "instagram://app",
  snapchat: "snapchat://",
} as const;

// Display format used everywhere a match date/time is shown, e.g.
// "Wed, 27th May 2026 7:30PM" (weekday, ordinal day, long month, 12-hour time).
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export function ordinal(day: number) {
  const suffix =
    day >= 11 && day <= 13 ? "th" : day % 10 === 1 ? "st" : day % 10 === 2 ? "nd" : day % 10 === 3 ? "rd" : "th";
  return `${day}${suffix}`;
}
export function formatMatchDate(dateStr: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr?.trim() ?? "");
  if (!m) return dateStr ?? "";
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  if (Number.isNaN(d.getTime())) return dateStr;
  return `${WEEKDAYS[d.getDay()]}, ${ordinal(d.getDate())} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}
export function formatMatchTime(timeStr: string) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(timeStr?.trim() ?? "");
  if (!m) return timeStr ?? "";
  const h = Number(m[1]) % 24;
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m[2]}${h < 12 ? "AM" : "PM"}`;
}
export function formatMatchDateTime(dateStr: string, timeStr: string) {
  return [formatMatchDate(dateStr), formatMatchTime(timeStr)].filter(Boolean).join(" ");
}
const WEEKDAYS_LONG = [
  "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday",
];
// Title for a new draw: the date is appended automatically (today when no
// match date is set), as DD/MM without the year so the title fits one line.
// The default title becomes e.g. "Wednesday Match day - 30/12"; a custom
// title gains " - 30/12". Already-dated titles are returned unchanged
// (including legacy DD/MM/YYYY titles).
export function datedMatchTitle(title: string, dateStr: string, now = new Date()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr?.trim() ?? "");
  const d = m
    ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12);
  const base = title?.trim() ?? "";
  if (/\s-\s\d{2}\/\d{2}(\/\d{4})?$/.test(base)) return base;
  const short = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  if (!base || base.toLowerCase() === "matchday")
    return `${WEEKDAYS_LONG[d.getDay()]} Match day - ${short}`;
  return `${base} - ${short}`;
}

export function isDarkHex(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) return false;
  const n = parseInt(m[1], 16);
  const r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
}

export const backgroundChoices = [
  { label: "Auto", value: "" },
  { label: "Deep green", value: "#073c31" },
  { label: "Midnight", value: "#0b1220" },
  { label: "Royal blue", value: "#123a7d" },
  { label: "Burgundy", value: "#5b1220" },
  { label: "Sand", value: "#f1e6cf" },
  { label: "White", value: "#ffffff" },
  { label: "Slate", value: "#334155" },
];
