"use client";

import { ViewTransition, type ReactNode } from "react";
import { usePathname } from "next/navigation";

// Default to the forward animation so any new route navigation animates
// automatically, even if the caller does not pass transitionTypes.
const enter = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  "nav-instant": "none",
  default: "nav-forward",
};

const exit = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  "nav-instant": "none",
  default: "nav-forward",
};

// One place to wire route-level view transitions for the whole app.
// Lives inside Providers and keys on the pathname so every route change
// (including future routes) gets the directional fade/slide without each
// page opting in. Back navigations can override the direction with
// router.push(path, { transitionTypes: ["nav-back"] }).
export default function RouteTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  return (
    <ViewTransition key={pathname} enter={enter} exit={exit} default="none">
      {children}
    </ViewTransition>
  );
}
