import { ActionIcon, Group, Loader } from "@mantine/core";

type LandingBottomBarProps = {
  onContinue?: () => void;
  loading?: boolean;
};

// Bottom bar of the landing name screen: no back button (arrival screen),
// forward arrow right in a white square button (same treatment as the
// editor's add button).
export default function LandingBottomBar({ onContinue, loading = false }: LandingBottomBarProps) {
  const unavailable = !onContinue;
  const disabled = unavailable || loading;
  return (
    <Group
      h={64}
      justify="flex-end"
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
        radius={10}
        size={44}
        aria-label="Continue"
        aria-busy={loading || undefined}
        onClick={onContinue}
        disabled={disabled}
        style={{
          background: unavailable ? "#262626" : "#ffffff",
          border: "1px solid #424242",
        }}
      >
        {loading ? (
          <Loader size={18} color="#000000" aria-hidden />
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            style={{ width: 22, height: 22, display: "block" }}
            aria-hidden
          >
            <path
              d="M5 12h14M13 5l7 7-7 7"
              stroke={unavailable ? "#6b6b6b" : "#000000"}
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        )}
      </ActionIcon>
    </Group>
  );
}
