"use client";

import { useEffect, useState } from "react";

// Height of the *visible* viewport. On phones the software keyboard covers
// the bottom of innerHeight, so layouts sized to 100dvh push pinned bars
// underneath it. Track visualViewport so the shell (and its bottom bar)
// sit directly above the keyboard.
export function useVisualViewportHeight(): number {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const update = () => setHeight(viewport.height);
    update();
    viewport.addEventListener("resize", update);
    return () => viewport.removeEventListener("resize", update);
  }, []);

  return height ?? 0;
}
