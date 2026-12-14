import { ActionIcon, Group, Text } from "@mantine/core";

type TemplatesTopBarProps = {
  title?: string;
  addLabel?: string;
  onAdd?: () => void;
};
const PLUS_ICON_PATH = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z";

// Top bar of a listing: heading left, white square plus right.
export default function TemplatesTopBar({
  title = "Templates",
  addLabel = "New template",
  onAdd,
}: TemplatesTopBarProps) {
  return (
    <Group h={56} gap={8} px={16} wrap="nowrap" style={{ color: "#ffffff" }}>
      <Text
        component="h1"
        fz={20}
        fw={600}
        lh={1.3}
        style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", margin: 0 }}
      >
        {title}
      </Text>
      <ActionIcon
        radius={10}
        size={40}
        aria-label={addLabel}
        onClick={onAdd}
        disabled={!onAdd}
        style={{ background: "#ffffff", border: "1px solid #424242", flex: "none" }}
      >
        <svg
          viewBox="0 0 24 24"
          width={22}
          height={22}
          fill="none"
          style={{ display: "block" }}
          aria-hidden
        >
          <path d={PLUS_ICON_PATH} fill="#000000" />
        </svg>
      </ActionIcon>
    </Group>
  );
}
