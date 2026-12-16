"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Box, Group } from "@mantine/core";

import EditorBottomBar from "@/components/schedule/editor-bottom-bar";
import EditorHeader from "@/components/schedule/editor-header";
import EmptyBlock from "@/components/schedule/empty-block";
import TimeBlock from "@/components/schedule/time-block";
import {
  BLOCK_GAP,
  MIN_FILLED_HEIGHT,
  PX_PER_MINUTE,
  buildCreatorBlocks,
  formatClock,
  formatClockForInput,
} from "@/components/schedule/template-data";
import { useCategories, useTemplate, useTemplateBlocks, queryKeys } from "@/db/hooks";
import { createBlock, createTemplate, renameTemplate, updateBlock } from "@/db/mutations";
import { takeBlockDraft } from "@/db/block-return";
import BlockEditor from "./block-editor";
import TemplateLanding from "./template-landing";
import { useVisualViewportHeight } from "@/components/schedule/use-visual-viewport-height";

type BlockTarget = {
  mode: "create" | "edit";
  id?: string;
  presetStart?: string;
  presetEnd?: string;
};

type TemplateEditorProps = {
  templateId?: string;
  initialName?: string;
};

export default function TemplateEditor({
  templateId: routeId,
  initialName = "",
}: TemplateEditorProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  // Consume a stashed block draft exactly once, during first render, so the
  // restored block step gets deterministic initial values (an effect-based
  // reset raced remounts and lost the draft).
  const [restoredDraft, setRestoredDraft] = useState(() => (routeId ? takeBlockDraft() : null));
  const [step, setStep] = useState<"name" | "creator" | "block">(() =>
    routeId ? (restoredDraft ? "block" : "creator") : "name",
  );
  const [name, setName] = useState(initialName);
  const [templateId] = useState<string | null>(routeId ?? null);
  const viewportHeight = useVisualViewportHeight();
  const [blockTarget, setBlockTarget] = useState<BlockTarget | null>(() =>
    routeId && restoredDraft
      ? restoredDraft.mode === "edit" && restoredDraft.blockId
        ? { mode: "edit", id: restoredDraft.blockId }
        : { mode: "create" }
      : null,
  );
  const { categories } = useCategories();
  const { blocks: dbBlocks } = useTemplateBlocks(templateId);
  const { template: routeTemplate } = useTemplate(routeId ?? null);

  const displayName = name || routeTemplate?.name || "";

  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const filled = dbBlocks.map((b) => ({
    id: b.id,
    title: b.title,
    hex: categoryById.get(b.categoryId)?.hex ?? "#424242",
    startMinutes: b.startMinutes,
    endMinutes: b.endMinutes,
  }));
  const blocks = buildCreatorBlocks(filled);

  const columnHeight =
    blocks.reduce((total, block) => {
      if (block.kind === "filled") {
        return total + Math.max(block.durationMinutes * PX_PER_MINUTE, MIN_FILLED_HEIGHT);
      }
      return total + 52;
    }, 0) +
    BLOCK_GAP * Math.max(0, blocks.length - 1);

  const tops: number[] = [];
  let offset = 0;
  for (const block of blocks) {
    tops.push(offset);
    offset +=
      (block.kind === "filled"
        ? Math.max(block.durationMinutes * PX_PER_MINUTE, MIN_FILLED_HEIGHT)
        : 52) + BLOCK_GAP;
  }

  const invalidateTemplate = async () => {
    if (!templateId) return;
    await queryClient.invalidateQueries({ queryKey: queryKeys.templateBlocks(templateId) });
    await queryClient.invalidateQueries({ queryKey: queryKeys.templates });
  };

  const defaultCategoryId = categories[0]?.id ?? "";

  const stepKey =
    step === "block" && blockTarget ? `block-${blockTarget.mode}-${blockTarget.id ?? "new"}` : step;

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
      <Box
        key={stepKey}
        className="step-enter"
        style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: "column" }}
      >
        {step === "block" && blockTarget ? (
          <BlockEditor
            key={`${blockTarget.mode}-${blockTarget.id ?? "new"}-${blockTarget.presetStart ?? ""}-${blockTarget.presetEnd ?? ""}`}
            mode={blockTarget.mode}
            blockId={blockTarget.mode === "edit" ? blockTarget.id : undefined}
            initialValues={
              restoredDraft &&
              ((restoredDraft.mode === "edit" && blockTarget.mode === "edit") ||
                (restoredDraft.mode === "create" && blockTarget.mode === "create"))
                ? restoredDraft.values.categoryId
                  ? restoredDraft.values
                  : { ...restoredDraft.values, categoryId: defaultCategoryId }
                : blockTarget.mode === "edit" && blockTarget.id != null
                  ? (() => {
                      const found = dbBlocks.find((b) => b.id === blockTarget.id);
                      return found
                        ? {
                            title: found.title,
                            start: formatClockForInput(found.startMinutes),
                            end: formatClockForInput(found.endMinutes),
                            categoryId: found.categoryId,
                          }
                        : {
                            title: "",
                            start: "00:00",
                            end: "06:00",
                            categoryId: defaultCategoryId,
                          };
                    })()
                  : {
                      title: "",
                      start: blockTarget.presetStart ?? "00:00",
                      end: blockTarget.presetEnd ?? "06:00",
                      categoryId: defaultCategoryId,
                    }
            }
            onSave={async (values) => {
              if (!templateId) return;
              if (blockTarget.mode === "edit" && blockTarget.id) {
                await updateBlock(blockTarget.id, values);
              } else {
                await createBlock(templateId, values);
              }
              await invalidateTemplate();
              setRestoredDraft(null);
              setBlockTarget(null);
              setStep("creator");
            }}
            onBack={() => {
              setRestoredDraft(null);
              setBlockTarget(null);
              setStep("creator");
            }}
          />
        ) : step === "name" ? (
          <TemplateLanding
            initialName={name}
            onContinue={async (values) => {
              setName(values.name);
              if (templateId) {
                await renameTemplate(templateId, values.name);
                await queryClient.invalidateQueries({ queryKey: queryKeys.templates });
              } else {
                const id = await createTemplate(values.name);
                await queryClient.invalidateQueries({ queryKey: queryKeys.templates });
                router.replace(`/schedule/templates/edit?id=${id}`, {
                  transitionTypes: ["nav-forward"],
                });
                return;
              }
              setStep("creator");
            }}
          />
        ) : (
          <>
            <EditorHeader title={displayName} onEdit={() => setStep("name")} />

            <Box
              style={{
                flex: 1,
                minHeight: 0,
                paddingInline: 16,
                paddingTop: 8,
                overflowY: "auto",
              }}
            >
              <Group align="flex-start" gap={12} wrap="nowrap">
                <Box
                  style={{
                    width: 52,
                    flex: "none",
                    position: "relative",
                    height: columnHeight + 24,
                  }}
                >
                  {blocks.map((block, i) => (
                    <Box
                      key={`start-${i}`}
                      style={{
                        position: "absolute",
                        right: 0,
                        top: tops[i],
                        fontSize: 15,
                        lineHeight: 1.3,
                        color: "#c9c9c9",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {formatClock(block.startMinutes)}
                    </Box>
                  ))}
                  <Box
                    style={{
                      position: "absolute",
                      right: 0,
                      top: columnHeight,
                      fontSize: 15,
                      lineHeight: 1.3,
                      color: "#c9c9c9",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {formatClockForInput(1440)}
                  </Box>
                </Box>

                <Box
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: "flex",
                    flexDirection: "column",
                    gap: BLOCK_GAP,
                  }}
                >
                  {blocks.map((block, i) =>
                    block.kind === "filled" ? (
                      <Box
                        key={block.id}
                        style={{
                          height: Math.max(
                            block.durationMinutes * PX_PER_MINUTE,
                            MIN_FILLED_HEIGHT,
                          ),
                        }}
                      >
                        <TimeBlock
                          title={block.title}
                          durationLabel={block.durationLabel}
                          hex={block.hex}
                          onClick={() => {
                            setBlockTarget({ mode: "edit", id: block.id });
                            setStep("block");
                          }}
                        />
                      </Box>
                    ) : (
                      <EmptyBlock
                        key={`empty-${i}`}
                        durationLabel={block.durationLabel}
                        onClick={() => {
                          setBlockTarget({
                            mode: "create",
                            presetStart: formatClockForInput(block.startMinutes),
                            presetEnd: formatClockForInput(block.endMinutes),
                          });
                          setStep("block");
                        }}
                      />
                    ),
                  )}
                </Box>
              </Group>
            </Box>

            <EditorBottomBar
              onBack={() => router.push("/schedule/templates", { transitionTypes: ["nav-back"] })}
              onAdd={() => {
                setBlockTarget({ mode: "create" });
                setStep("block");
              }}
            />
          </>
        )}
      </Box>
    </Box>
  );
}
