"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTemplate } from "@/db/hooks";
import NotFoundScreen from "@/components/schedule/not-found-screen";
import ScreenShell from "@/components/schedule/screen-shell";
import { LoadingContent, LoadingScreen } from "@/components/ui/loading";
import TemplateEditor from "../new/template-editor";

// Edit template (?id=…): query param (not [id]) because output:"export"
// cannot prerender runtime UUID segments — same pattern as categories.
function EditTemplateContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const router = useRouter();
  const { template, isPending } = useTemplate(id);

  if (!id || (!template && !isPending)) {
    return (
      <ScreenShell>
        <NotFoundScreen
          message="Template not found."
          onBack={() => router.push("/schedule/templates", { transitionTypes: ["nav-back"] })}
        />
      </ScreenShell>
    );
  }

  if (!template) {
    return (
      <ScreenShell>
        <LoadingContent label="Loading template" />
      </ScreenShell>
    );
  }

  return <TemplateEditor templateId={template.id} initialName={template.name} />;
}

export default function EditScheduleTemplatePage() {
  return (
    <Suspense fallback={<LoadingScreen label="Loading template" />}>
      <EditTemplateContent />
    </Suspense>
  );
}
