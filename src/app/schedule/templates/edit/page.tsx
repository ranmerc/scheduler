"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Box, Group, Loader, Text } from "@mantine/core";
import { useTemplate } from "@/db/hooks";
import TemplateEditor from "../new/template-editor";

// Edit template (?id=…): query param (not [id]) because output:"export"
// cannot prerender runtime UUID segments — same pattern as categories.
function EditTemplateContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const { template, isPending } = useTemplate(id);

  if (!id || (!template && !isPending)) {
    return (
      <Box px={16} py={24}>
        <Text fz={16} lh={1.4} c="#c9c9c9" style={{ margin: 0 }}>
          Template not found.
        </Text>
      </Box>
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
