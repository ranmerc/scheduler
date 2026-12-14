import type { Metadata } from "next";
import TemplatesListing from "./templates-listing";

export const metadata: Metadata = {
  title: "Templates · Scheduler",
  description: "Your schedule templates",
};

export default function ScheduleTemplatesPage() {
  return <TemplatesListing />;
}
