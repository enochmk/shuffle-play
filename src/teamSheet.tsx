import { memo } from "react";
import { View, Text, Image } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import Svg, { Circle, Ellipse, Line, Path, Rect } from "react-native-svg";
import { Kit } from "./kit";
import {
  columnsFor,
  isDarkHex,
  type Arrangement,
  type Page,
  type TemplateId,
} from "./shareCore";

type Tok = {
  bg: [string, string];
  ink: string;
  muted: string;
  card: string;
  cardBorder?: string;
  jerseys: boolean;
  footerOnDark: boolean;
};
const details = {
  shadow: "#000",
  stripe: "#ffffff08",
  glow: "#bdfa681f",
  highlight: "#bdfa68",
  divider: "#e5e7eb",
  count: "#fff",
};

export const TOKENS: Record<TemplateId, Tok> = {
  Classic: { bg: ["#f2f6f3", "#e3efe7"], ink: "#092d24", muted: "#527065", card: "#ffffff", jerseys: true, footerOnDark: false },
  "Football Pitch": { bg: ["#0b7a4b", "#065c37"], ink: "#ffffff", muted: "#cdeeda", card: "#04301fbb", jerseys: false, footerOnDark: true },
  "Dark Mode": { bg: ["#131f1a", "#0a1210"], ink: "#f4faf6", muted: "#9db3a8", card: "#1b2b23", jerseys: true, footerOnDark: true },
  Minimal: { bg: ["#ffffff", "#ffffff"], ink: "#111111", muted: "#6b7280", card: "transparent", jerseys: false, footerOnDark: false },
  Neon: { bg: ["#05060f", "#0d0620"], ink: "#ffffff", muted: "#a5b4fc", card: "#12122b", cardBorder: "#22d3ee", jerseys: true, footerOnDark: true },
  Stadium: { bg: ["#0b2a5b", "#071a3a"], ink: "#ffffff", muted: "#bcd3f5", card: "#0e2f63cc", cardBorder: "#d4af3766", jerseys: true, footerOnDark: true },
  Glassmorphism: { bg: ["#3555d6", "#0ea47a"], ink: "#ffffff", muted: "#dbeafe", card: "#ffffff26", cardBorder: "#ffffff59", jerseys: false, footerOnDark: true },
  "Matchday Poster": { bg: ["#06281d", "#04120c"], ink: "#ffffff", muted: "#a7f3d0", card: "#ffffff14", cardBorder: "#bdfa6859", jerseys: true, footerOnDark: true },
};

function Football({ size, opacity = 1 }: { size: number; opacity?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100" opacity={opacity}>
      <Circle cx="50" cy="50" r="48" fill="#ffffff" />
      <Path d="M50 32 67 44 61 64H39L33 44Z" fill="#073c31" />
      <Path d="M50 32V4M67 44l23-7M61 64l14 20M39 64L25 84M33 44L10 37" stroke="#073c31" strokeWidth="4" />
      <Path d="M38 12l10 6M78 30l4 11M70 74l-9 5M30 74l-9 5M22 30l-4 11" stroke="#073c31" strokeWidth="4" fill="none" />
    </Svg>
  );
}

function PitchLines({ w, h }: { w: number; h: number }) {
  const stroke = "#ffffff66";
  return (
    <Svg width={w} height={h} style={{ position: "absolute" }} viewBox={`0 0 ${w} ${h}`}>
      <Rect x={36} y={36} width={w - 72} height={h - 72} fill="none" stroke={stroke} strokeWidth="3" />
      <Line x1={36} y1={h / 2} x2={w - 36} y2={h / 2} stroke={stroke} strokeWidth="3" />
      <Circle cx={w / 2} cy={h / 2} r={w * 0.11} fill="none" stroke={stroke} strokeWidth="3" />
      <Rect x={w / 2 - w * 0.17} y={36} width={w * 0.34} height={h * 0.13} fill="none" stroke={stroke} strokeWidth="3" />
      <Rect x={w / 2 - w * 0.17} y={h - 36 - h * 0.13} width={w * 0.34} height={h * 0.13} fill="none" stroke={stroke} strokeWidth="3" />
    </Svg>
  );
}

function StadiumArcs({ w }: { w: number }) {
  return (
    <Svg width={w} height={w * 0.55} viewBox={`0 0 ${w} ${w * 0.55}`} style={{ position: "absolute", top: 0 }}>
      {[0.32, 0.52, 0.72, 0.92].map((s, i) => (
        <Ellipse key={i} cx={w / 2} cy={-w * 0.12} rx={w * s} ry={w * s * 0.42} fill="none" stroke={i % 2 ? "#ffffff2e" : "#d4af3755"} strokeWidth="3" />
      ))}
      <Circle cx={w * 0.06} cy={w * 0.1} r={w * 0.035} fill="#ffffff" opacity={0.75} />
      <Circle cx={w * 0.94} cy={w * 0.1} r={w * 0.035} fill="#ffffff" opacity={0.75} />
    </Svg>
  );
}

function NeonGlow({ w }: { w: number }) {
  return (
    <Svg width={w} height={w} viewBox={`0 0 ${w} ${w}`} style={{ position: "absolute" }}>
      <Circle cx={w * 0.12} cy={w * 0.08} r={w * 0.3} fill="#22d3ee" opacity={0.13} />
      <Circle cx={w * 0.92} cy={w * 0.3} r={w * 0.26} fill="#e879f9" opacity={0.11} />
      <Circle cx={w * 0.5} cy={w * 1.02} r={w * 0.34} fill="#22d3ee" opacity={0.08} />
    </Svg>
  );
}

export const TeamSheet = memo(function TeamSheet({
  template,
  page,
  font,
  title,
  meta,
  footer,
  showBrand,
  background,
  arrangement,
  pageIndex,
  pageCount,
}: {
  template: TemplateId;
  page: Page;
  font: number;
  title: string;
  meta: string[];
  footer: string;
  showBrand: boolean;
  background: string;
  arrangement: Arrangement;
  pageIndex: number;
  pageCount: number;
}) {
  const tok = TOKENS[template];
  const customBg = background ? isDarkHex(background) : null;
  const ink = customBg === null ? tok.ink : customBg ? "#ffffff" : "#14231d";
  const muted = customBg === null ? tok.muted : customBg ? "#d7e3dc" : "#5b6f66";
  const { width: w, height: h } = page;
  const pad = Math.round(w * 0.045);
  const cols = columnsFor(w, Math.max(1, page.blocks.length), arrangement);
  const minimal = template === "Minimal";
  const poster = template === "Matchday Poster";
  const showFootball = template === "Classic" || poster;
  return (
    <View style={{ width: w, height: h, overflow: "hidden", backgroundColor: background || tok.bg[1] }}>
      <LinearGradient
        colors={background ? [background, background] : tok.bg}
        style={{ position: "absolute", inset: 0 }}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      />
      {!background && template === "Football Pitch" && (
        <View style={{ position: "absolute", inset: 0, flexDirection: "row" }}>
          {Array.from({ length: 8 }, (_, i) => (
            <View key={i} style={{ flex: 1, backgroundColor: i % 2 ? details.stripe : "transparent" }} />
          ))}
        </View>
      )}
      {!background && template === "Football Pitch" && <PitchLines w={w} h={h} />}
      {!background && template === "Stadium" && <StadiumArcs w={w} />}
      {!background && template === "Neon" && <NeonGlow w={w} />}
      {!background && poster && (
        <View
          style={{
            position: "absolute",
            right: -w * 0.18,
            top: -h * 0.12,
            width: w * 0.55,
            height: h * 0.5,
            backgroundColor: details.glow,
            transform: [{ rotate: "24deg" }],
          }}
        />
      )}
      {showFootball && !background && (
        <View style={{ position: "absolute", right: pad * 0.6, bottom: pad * 1.6, opacity: poster ? 0.22 : 0.1 }}>
          <Football size={w * 0.2} />
        </View>
      )}
      <View style={{ flex: 1, padding: pad, gap: font * 0.55 }}>
        <View style={{ gap: font * 0.18 }}>
          <Text
            style={{
              color: ink,
              fontSize: poster ? font * 2.3 : font * 1.75,
              fontWeight: "900",
              letterSpacing: poster ? 0.5 : -0.5,
              textTransform: poster ? "uppercase" : "none",
              lineHeight: font * 2.2,
            }}
          >
            {title || "Matchday"}
          </Text>
          {meta.map((m) => (
            <Text key={m} style={{ color: poster ? details.highlight : muted, fontSize: font * 0.95, fontWeight: "700" }}>
              {m}
            </Text>
          ))}
          {poster && <View style={{ height: 6, width: w * 0.22, backgroundColor: details.highlight, borderRadius: 3, marginTop: font * 0.2 }} />}
        </View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: Math.round(w * 0.015) }}>
          {page.blocks.map((b, i) => (
            <View
              key={i}
              style={{
                width: `${100 / cols - 1.2}%`,
                backgroundColor: tok.card,
                borderRadius: minimal ? 0 : font * 0.45,
                borderWidth: minimal ? 0 : template === "Neon" ? 2.5 : 1.5,
                borderColor: minimal ? "transparent" : template === "Neon" ? b.color : (tok.cardBorder ?? "transparent"),
                borderTopWidth: minimal ? 0 : font * 0.28,
                borderTopColor: b.color,
                padding: minimal ? 0 : font * 0.5,
                paddingBottom: minimal ? font * 0.4 : font * 0.55,
                marginBottom: minimal ? font * 0.45 : 0,
                borderBottomWidth: minimal ? 1 : undefined,
                borderBottomColor: minimal ? details.divider : undefined,
                gap: font * 0.22,
                shadowColor: template === "Neon" ? b.color : details.shadow,
                shadowOpacity: template === "Neon" ? 0.55 : minimal ? 0 : 0.12,
                shadowRadius: template === "Neon" ? 16 : 8,
                shadowOffset: { width: 0, height: 3 },
              }}
            >
              <View style={{ flexDirection: "row", alignItems: "center", gap: font * 0.35 }}>
                {tok.jerseys && <Kit color={b.color} size={font * 1.7} />}
                <Text style={{ color: ink, fontSize: font * 1.08, fontWeight: "800", flexShrink: 1 }}>
                  {b.name}
                  {b.continued ? " (cont.)" : ""}
                </Text>
                <View style={{ backgroundColor: b.color, borderRadius: font * 0.5, paddingHorizontal: font * 0.4, paddingVertical: font * 0.1 }}>
                  <Text style={{ color: details.count, fontSize: font * 0.72, fontWeight: "800" }}>{b.lines.length}</Text>
                </View>
              </View>
              {b.lines.map((l, j) => (
                <Text key={j} style={{ color: ink, fontSize: font, lineHeight: font * 1.38, fontWeight: "500" }}>
                  {l}
                </Text>
              ))}
            </View>
          ))}
        </View>
        <View style={{ flex: 1 }} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: font * 0.4 }}>
          {poster && <Football size={font * 1.9} />}
          {showBrand && (
            <>
              <Image source={require("../assets/icon.png")} style={{ width: font * 1.7, height: font * 1.7, borderRadius: font * 0.4 }} />
              <Text style={{ color: ink, fontSize: font * 0.8, fontWeight: "700", flexShrink: 1 }}>
                {footer ? `${footer} · Made with ShufflePlay` : "Made with ShufflePlay"}
              </Text>
            </>
          )}
          {!showBrand && !!footer && (
            <Text style={{ color: ink, fontSize: font * 0.8, fontWeight: "600" }}>{footer}</Text>
          )}
          <View style={{ flex: 1 }} />
          {pageCount > 1 && (
            <Text style={{ color: muted, fontSize: font * 0.75, fontWeight: "700" }}>
              Page {pageIndex + 1} of {pageCount}
            </Text>
          )}
        </View>
      </View>
    </View>
  );
});
