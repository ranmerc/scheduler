import type { Metadata } from "next";
import CategoriesListing from "./categories-listing";

export const metadata: Metadata = {
  title: "Categories · Scheduler",
  description: "Your schedule categories",
};

export default function ScheduleTemplateCategoriesPage() {
  return <CategoriesListing />;
}
