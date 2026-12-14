import { Box, Group, Text } from "@mantine/core";
import ListingBottomBar from "./listing-bottom-bar";

// Shared dead-end state for ?id= routes: without chrome the user has no way
// back, so it keeps the app's header + bottom-back bar.
export default function NotFoundScreen({
  message,
  onBack,
}: {
  message: string;
  onBack: () => void;
}) {
  return (
    <>
      <Group h={56} px={16} align="center" wrap="nowrap" style={{ color: "#ffffff", flex: "none" }}>
        <Text component="h1" fz={20} fw={600} lh={1.3} style={{ margin: 0 }}>
          Not found
        </Text>
      </Group>
      <Box style={{ flex: 1, minHeight: 0, paddingInline: 16, paddingTop: 8 }}>
        <Text fz={15} lh={1.5} c="#c9c9c9" style={{ margin: 0 }}>
          {message}
        </Text>
      </Box>
      <ListingBottomBar onBack={onBack} />
    </>
  );
}
