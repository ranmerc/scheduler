// Creator layout helpers. Filled blocks expand to 20px/hour; empty blocks
// stay fixed small height. Block rows now come from the local database.

export type ScheduleColor =
  | "indigo"
  | "teal"
  | "lime"
  | "violet"
  | "blue"
  | "cyan"
  | "orange"
  | "gray"
  | "pink"
  | "yellow";

export type CreatorBlock =
  | {
      kind: "filled";
      id: string;
      title: string;
      hex: string;
      startMinutes: number;
      endMinutes: number;
      durationMinutes: number;
      durationLabel: string;
    }
  | {
      kind: "empty";
      startMinutes: number;
      endMinutes: number;
      durationMinutes: number;
      durationLabel: string;
    };

export const PX_PER_HOUR = 20;
export const PX_PER_MINUTE = PX_PER_HOUR / 60;
export const BLOCK_GAP = 14;
export const MIN_FILLED_HEIGHT = 52;

export function formatDuration(minutes: number): string {
  if (minutes % 60 === 0) return `${minutes / 60} h`;
  const wholeHours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return wholeHours > 0 ? `${wholeHours}h ${mins}m` : `${mins} min`;
}

export function formatClock(minutes: number): string {
  const withinDay = ((minutes % 1440) + 1440) % 1440;
  const h = Math.floor(withinDay / 60);
  const m = withinDay % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatClockForInput(minutes: number): string {
  return minutes >= 1440 ? "24:00" : formatClock(minutes);
}

export function buildCreatorBlocks(
  filled: Array<{
    id: string;
    title: string;
    hex: string;
    startMinutes: number;
    endMinutes: number;
  }>,
): CreatorBlock[] {
  const sorted = [...filled]
    .filter((b) => b.endMinutes > b.startMinutes)
    .sort((a, b) => a.startMinutes - b.startMinutes);
  const blocks: CreatorBlock[] = [];
  let cursor = 0;
  for (const block of sorted) {
    if (block.startMinutes > cursor) {
      blocks.push({
        kind: "empty",
        startMinutes: cursor,
        endMinutes: block.startMinutes,
        durationMinutes: block.startMinutes - cursor,
        durationLabel: formatDuration(block.startMinutes - cursor),
      });
    }
    blocks.push({
      kind: "filled",
      id: block.id,
      title: block.title,
      hex: block.hex,
      startMinutes: block.startMinutes,
      endMinutes: block.endMinutes,
      durationMinutes: block.endMinutes - block.startMinutes,
      durationLabel: formatDuration(block.endMinutes - block.startMinutes),
    });
    cursor = Math.max(cursor, block.endMinutes);
  }
  if (cursor < 1440) {
    blocks.push({
      kind: "empty",
      startMinutes: cursor,
      endMinutes: 1440,
      durationMinutes: 1440 - cursor,
      durationLabel: formatDuration(1440 - cursor),
    });
  }
  return blocks;
}
