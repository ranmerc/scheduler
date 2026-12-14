"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Box, Group, Loader } from "@mantine/core";
import { useTemplate } from "@/db/hooks";
import NotFoundScreen from "@/components/schedule/not-found-screen";
import ScreenShell from "@/components/schedule/screen-shell";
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
          onBack={() => router.push("/schedule/templates")}
        />
      </ScreenShell>
    );
  }

  if (!template) {
    return (
      <Box px={16} py={24}>
        <Group justify="center" py={32}>
          <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading template" />
        </Group>
      </Box>
    );
  }

  return <TemplateEditor templateId={template.id} initialName={template.name} />;
}

export default function EditScheduleTemplatePage() {
  return (
    <Suspense fallback={null}>
      <EditTemplateContent />
    </Suspense>
  );
}
