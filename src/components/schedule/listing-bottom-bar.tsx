import { ActionIcon, Group } from "@mantine/core";

const BACK_ICON_PATH = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z";

type ListingBottomBarProps = {
  onBack?: () => void;
};

// Bottom bar of the listing screens: back arrow left only (→ home).
// Same chrome as EditorBottomBar (64px, top border), no right action.
export default function ListingBottomBar({ onBack }: ListingBottomBarProps) {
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
    </Group>
  );
}
