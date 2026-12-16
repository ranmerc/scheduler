import { Box, Group, Stack, Text } from "@mantine/core";

type TemplateCardProps = {
  name: string;
  meta: string;
  onClick?: () => void;
};

// One created template row in the listing: name, meta line, chevron right.
// Same outline as blocks (1px #424242, 12px radius). Without `onClick` it is
// a read-only display (repeat step): no button role and no chevron, so it
// does not advertise navigation that is not there.
export default function TemplateCard({ name, meta, onClick }: TemplateCardProps) {
  const interactive = Boolean(onClick);
  return (
    <Box
      component={interactive ? "button" : "div"}
      type={interactive ? "button" : undefined}
      className={interactive ? "pressable" : undefined}
      px={14}
      py={14}
      onClick={onClick}
      style={{
        background: "#000000",
        border: "1px solid #424242",
        borderRadius: 12,
        cursor: onClick ? "pointer" : undefined,
        width: "100%",
        fontFamily: "inherit",
        textAlign: "left",
      }}
    >
      <Group align="center" gap={14} wrap="nowrap">
        <Stack gap={2} style={{ flex: 1, minWidth: 0 }}>
          <Text fz={16} fw={600} lh={1.4} c="#ffffff" truncate="end" style={{ margin: 0 }}>
            {name}
          </Text>
          <Text fz={13} lh={1.4} c="#c9c9c9" truncate="end" style={{ margin: 0 }}>
            {meta}
          </Text>
        </Stack>
        {interactive ? (
          <svg
            viewBox="0 0 24 24"
            width={18}
            height={18}
            fill="none"
            style={{ display: "block", flex: "none", color: "#c9c9c9" }}
            aria-hidden
          >
            <path
              d="M9 6l6 6-6 6"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ) : null}
      </Group>
    </Box>
  );
}
