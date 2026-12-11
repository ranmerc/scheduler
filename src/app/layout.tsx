import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Scheduler",
  description: "Your daily scheduler",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
