import type { Metadata } from "next";
import ApplyCalendar from "./apply-calendar";

export const metadata: Metadata = {
  title: "Apply template · Scheduler",
  description: "Apply a schedule template to days",
};

export default function ApplyPage() {
  return <ApplyCalendar />;
}
