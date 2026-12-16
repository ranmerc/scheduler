"use client";

import { useRouter } from "next/navigation";
import { Box, Group, Loader, Stack, Text } from "@mantine/core";
import ListingBottomBar from "@/components/schedule/listing-bottom-bar";
import TemplateCard from "@/components/schedule/template-card";
import TemplatesTopBar from "@/components/schedule/templates-top-bar";
import { formatDuration } from "@/components/schedule/template-data";
import { useTemplateSummaries } from "@/db/hooks";
import { useVisualViewportHeight } from "@/components/schedule/use-visual-viewport-height";

function metaFor(blockCount: number, totalMinutes: number): string {
  const noun = blockCount === 1 ? "block" : "blocks";
  return `${blockCount} ${noun} · ${formatDuration(totalMinutes)} filled`;
}

export default function TemplatesListing() {
  const router = useRouter();
  const viewportHeight = useVisualViewportHeight();
  const { templates, isPending, error } = useTemplateSummaries();

  return (
    <Box
      h={viewportHeight > 0 ? viewportHeight : "100dvh"}
      style={{
        background: "#000000",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
      }}
    >
      <TemplatesTopBar
        onAdd={() => router.push("/schedule/templates/new", { transitionTypes: ["nav-forward"] })}
      />
      <Box
        style={{
          flex: 1,
          minHeight: 0,
          paddingInline: 16,
          paddingTop: 8,
          paddingBottom: 24,
          overflowY: "auto",
        }}
      >
        {isPending ? (
          <Group justify="center" py={32}>
            <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading templates" />
          </Group>
        ) : error ? (
          <Text fz={15} c="#f03e3e" className="message-enter" style={{ margin: 0 }}>
            Could not load templates: {error.message}
          </Text>
        ) : templates.length === 0 ? (
          <Text fz={15} c="#c9c9c9" className="screen-reveal" style={{ margin: 0 }}>
            No templates yet. Tap + to create one.
          </Text>
        ) : (
          <Stack gap={12} className="stagger-list screen-reveal">
            {templates.map((template) => (
              <TemplateCard
                key={template.id}
                name={template.name}
                meta={metaFor(template.blockCount, template.totalMinutes)}
                onClick={() =>
                  router.push(`/schedule/templates/edit?id=${template.id}`, {
                    transitionTypes: ["nav-forward"],
                  })
                }
              />
            ))}
          </Stack>
        )}
      </Box>
      <ListingBottomBar onBack={() => router.push("/", { transitionTypes: ["nav-back"] })} />
    </Box>
  );
}
