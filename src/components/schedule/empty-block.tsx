import { Box, Text } from "@mantine/core";

type EmptyBlockProps = {
  durationLabel: string;
  onClick?: () => void;
};

// Unfilled time range in the creator showing only its duration.
// FIXED small height (content-sized) regardless of duration — a 24h empty
// block is the same height as a 6h empty block. Only after a task is added
// does the block expand to its allotted time (TimeBlock).
export default function EmptyBlock({ durationLabel, onClick }: EmptyBlockProps) {
  return (
    <Box
      px={14}
      py={14}
      onClick={onClick}
      style={{
        background: "#000000",
        border: "1px solid #424242",
        borderRadius: 12,
        cursor: onClick ? "pointer" : undefined,
      }}
    >
      <Text fz={16} lh={1.4} c="#c9c9c9" style={{ margin: 0 }}>
        {durationLabel}
      </Text>
    </Box>
  );
}
