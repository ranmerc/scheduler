import { Box, Group, Text } from "@mantine/core";
import type { ScheduleColor } from "./template-data";

// Preset palette (seed categories). New categories carry arbitrary hex; the
// foreground for those is computed from luminance in resolveBlockPalette.
export const EVENT_COLORS: Record<ScheduleColor, { bg: string; fg: string }> = {
  indigo: { bg: "#1b2864", fg: "#edf2ff" },
  teal: { bg: "#04402e", fg: "#e6fcf5" },
  lime: { bg: "#2e4a07", fg: "#f4fce3" },
  violet: { bg: "#301f62", fg: "#f3f0ff" },
  blue: { bg: "#0c3256", fg: "#e7f5ff" },
  cyan: { bg: "#063943", fg: "#e3fafc" },
  orange: { bg: "#6d2408", fg: "#fff4e6" },
  gray: { bg: "#111315", fg: "#f8f9fa" },
  pink: { bg: "#530f27", fg: "#fff0f6" },
  yellow: { bg: "#733c00", fg: "#fff9db" },
};

export const PRESET_BG_TO_FG = new Map(
  Object.values(EVENT_COLORS).map((c) => [c.bg.toUpperCase(), c.fg]),
);

export function foregroundForHex(hex: string): string {
  const exact = PRESET_BG_TO_FG.get(hex.toUpperCase());
  if (exact) return exact;
  const m = /^#([0-9A-F]{2})([0-9A-F]{2})([0-9A-F]{2})$/i.exec(hex);
  if (!m) return "#ffffff";
  const r = parseInt(m[1] ?? "0", 16);
  const g = parseInt(m[2] ?? "0", 16);
  const b = parseInt(m[3] ?? "0", 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.55 ? "#000000" : "#ffffff";
}

export function resolveBlockPalette(hex: string): { bg: string; fg: string } {
  return { bg: hex, fg: foregroundForHex(hex) };
}

type TimeBlockProps = {
  title: string;
  durationLabel: string;
  hex: string;
  onClick?: () => void;
};

export default function TimeBlock({ title, durationLabel, hex, onClick }: TimeBlockProps) {
  const palette = resolveBlockPalette(hex);
  return (
    <Box
      component="button"
      type="button"
      h="100%"
      px={14}
      py={14}
      onClick={onClick}
      className="pressable"
      style={{
        display: "block",
        width: "100%",
        background: palette.bg,
        color: palette.fg,
        border: "1px solid #424242",
        borderRadius: 12,
        cursor: onClick ? "pointer" : undefined,
        fontFamily: "inherit",
        textAlign: "left",
      }}
    >
      <Group justify="space-between" align="baseline" gap={12} wrap="nowrap">
        <Text fz={16} lh={1.4} fw={600} truncate="end" style={{ margin: 0 }}>
          {title}
        </Text>
        <Text fz={16} lh={1.4} style={{ margin: 0, whiteSpace: "nowrap" }}>
          {durationLabel}
        </Text>
      </Group>
    </Box>
  );
}
