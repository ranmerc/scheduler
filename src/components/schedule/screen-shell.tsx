"use client";

import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { useVisualViewportHeight } from "./use-visual-viewport-height";

// Shared pinned shell: black ground sized to the visible viewport, column
// layout so the header stays top, the bottom bar bottom, and the middle
// scrolls (or holds the not-found message above the back bar).
export default function ScreenShell({ children }: { children: ReactNode }) {
  const viewportHeight = useVisualViewportHeight();
  return (
    <Box
      h={viewportHeight > 0 ? viewportHeight : "100dvh"}
      style={{
        background: "#000000",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      {children}
    </Box>
  );
}
