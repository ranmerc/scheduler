import type { Metadata, Viewport } from "next";
import TemplateEditor from "./template-editor";

export const metadata: Metadata = {
  title: "New schedule template · Scheduler",
  description: "Create a new schedule template",
};

// Resize layout viewport when the phone keyboard opens so the pinned
// bottom bar sits above it instead of underneath.
export const viewport: Viewport = {
  interactiveWidget: "resizes-content",
};

export default function NewScheduleTemplatePage() {
  return <TemplateEditor />;
}
