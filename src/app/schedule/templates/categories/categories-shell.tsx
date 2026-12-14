"use client";

import type { ReactNode } from "react";
import { Box } from "@mantine/core";
import { useVisualViewportHeight } from "../new/use-visual-viewport-height";

// Shared pinned shell for categories screens (listing + editor): black ground,
// header pinned top, bottom bar (editor) pinned bottom, middle scrolls.
export default function CategoriesShell({ children }: { children: ReactNode }) {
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
