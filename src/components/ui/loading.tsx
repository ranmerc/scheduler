"use client";

import { Box, Group, Loader } from "@mantine/core";
import ScreenShell from "@/components/schedule/screen-shell";

// Centered loader that fills the remaining flex space inside a ScreenShell.
export function LoadingContent({ label }: { label: string }) {
  return (
    <Box
      style={{
        flex: 1,
        minHeight: 0,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#000000",
      }}
    >
      <Group justify="center" py={32}>
        <Loader type="dots" color="#ffffff" size="lg" aria-label={label} />
      </Group>
    </Box>
  );
}

// Full-screen loading state, used as a Suspense fallback so route changes
// never flash an empty/white frame.
export function LoadingScreen({ label }: { label: string }) {
  return (
    <ScreenShell>
      <LoadingContent label={label} />
    </ScreenShell>
  );
}
