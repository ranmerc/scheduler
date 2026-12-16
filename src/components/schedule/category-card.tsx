import { Box, Group, Text } from "@mantine/core";

type CategoryCardProps = {
  name: string;
  hex: string;
  onClick?: () => void;
};

// One category row in the categories listing: color chip, name, chevron right.
// Same outline as TemplateCard (1px #424242, 12px radius, 14px padding).
export default function CategoryCard({ name, hex, onClick }: CategoryCardProps) {
  return (
    <Box
      component="button"
      type="button"
      className="pressable"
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
        <span
          aria-hidden
          style={{
            width: 20,
            height: 20,
            borderRadius: 6,
            border: "1px solid #424242",
            background: hex,
            display: "inline-block",
            flex: "none",
          }}
        />
        <Text
          fz={16}
          fw={600}
          lh={1.4}
          c="#ffffff"
          truncate="end"
          style={{ flex: 1, minWidth: 0, margin: 0 }}
        >
          {name}
        </Text>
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
      </Group>
    </Box>
  );
}
