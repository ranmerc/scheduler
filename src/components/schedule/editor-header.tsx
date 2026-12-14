import { ActionIcon, Group, Text } from "@mantine/core";

type EditorHeaderProps = {
  title: string;
  onEdit?: () => void;
};

const EDIT_ICON_PATH =
  "M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25zM20.71 7.04c.39-.39.39-1.02 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83z";

// Top heading of the schedule creation editor: schedule name + edit icon.
// Edit returns to step 1 (name) — wired by the parent.
export default function EditorHeader({ title, onEdit }: EditorHeaderProps) {
  return (
    <Group h={56} gap="sm" px={16} wrap="nowrap" style={{ color: "#ffffff" }}>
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
        variant="transparent"
        color="#ffffff"
        size={40}
        aria-label="Edit title"
        onClick={onEdit}
        disabled={!onEdit}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          style={{ width: 20, height: 20, display: "block" }}
          aria-hidden
        >
          <path d={EDIT_ICON_PATH} fill="currentColor" />
        </svg>
      </ActionIcon>
    </Group>
  );
}
