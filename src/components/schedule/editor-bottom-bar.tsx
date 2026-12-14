import { ActionIcon, Group } from "@mantine/core";

const BACK_ICON_PATH = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z";
const PLUS_ICON_PATH = "M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z";

type EditorBottomBarProps = {
  onBack?: () => void;
  onAdd?: () => void;
};

// Bottom action bar of the schedule creation editor: back left, add (+) right.
// Back is wired by the parent (discard warning → home). Add opens block creation.
export default function EditorBottomBar({ onBack, onAdd }: EditorBottomBarProps) {
  return (
    <Group
      h={64}
      justify="space-between"
      align="center"
      px={16}
      wrap="nowrap"
      style={{
        background: "#000000",
        borderTop: "1px solid #424242",
        flex: "none",
      }}
    >
      <ActionIcon
        variant="transparent"
        color="#ffffff"
        size={44}
        aria-label="Back"
        onClick={onBack}
        disabled={!onBack}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          style={{ width: 22, height: 22, display: "block" }}
          aria-hidden
        >
          <path d={BACK_ICON_PATH} fill="currentColor" />
        </svg>
      </ActionIcon>
      <ActionIcon
        radius={10}
        size={44}
        aria-label="Add block"
        onClick={onAdd}
        disabled={!onAdd}
        style={{ background: "#ffffff", border: "1px solid #424242" }}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          style={{ width: 24, height: 24, display: "block" }}
          aria-hidden
        >
          <path d={PLUS_ICON_PATH} fill="#000000" />
        </svg>
      </ActionIcon>
    </Group>
  );
}
