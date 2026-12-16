"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { ActionIcon, Box, Group, Loader, Stack, Text, UnstyledButton } from "@mantine/core";
import DiscardWarning from "@/components/schedule/discard-warning";
import { Controller, useForm } from "react-hook-form";
import CategorySelect from "@/components/schedule/category-select";
import FieldLabel from "@/components/schedule/field-label";
import NameField from "@/components/schedule/name-field";
import TimeField from "@/components/schedule/time-field";
import { blockSchema, type BlockValues } from "@/components/schedule/schedule-schema";
import { useCategories } from "@/db/hooks";
import { stashBlockDraft } from "@/db/block-return";
import { timeToMinutes } from "@/db/schema";

type BlockEditorProps = {
  mode: "create" | "edit";
  blockId?: string;
  initialValues: BlockValues;
  onSave: (values: {
    title: string;
    categoryId: string;
    startMinutes: number;
    endMinutes: number;
  }) => Promise<void> | void;
  onBack: () => void;
};

const BACK_ICON_PATH = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z";
const CHECK_ICON_PATH = "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z";

export default function BlockEditor({
  mode,
  blockId,
  initialValues,
  onSave,
  onBack,
}: BlockEditorProps) {
  const router = useRouter();
  const { categories, isPending } = useCategories();
  const {
    register,
    handleSubmit,
    control,
    getValues,
    setValue,
    formState: { errors, isValid, isDirty, isSubmitting },
  } = useForm<BlockValues>({
    resolver: zodResolver(blockSchema),
    defaultValues: initialValues,
    mode: "onChange",
  });
  const [discardOpen, setDiscardOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Categories load async; if the form mounted with an empty categoryId
  // (fresh create before load, or a restored draft stashed while no
  // categories existed), adopt the first category once available.
  const firstCategoryId = categories[0]?.id;
  useEffect(() => {
    if (!firstCategoryId) return;
    if (!getValues("categoryId")) {
      setValue("categoryId", firstCategoryId, { shouldValidate: true });
    }
  }, [firstCategoryId, getValues, setValue]);

  const handleBack = () => {
    if (isDirty) setDiscardOpen(true);
    else onBack();
  };

  const goToCategories = (target: "list" | "new") => {
    stashBlockDraft({
      values: getValues(),
      mode,
      blockId: mode === "edit" ? blockId : undefined,
    });
    router.push(
      target === "new"
        ? "/schedule/templates/categories/new?returnTo=block"
        : "/schedule/templates/categories?returnTo=block",
      { transitionTypes: ["nav-forward"] },
    );
  };

  const submit = handleSubmit(async (values) => {
    setSaveError(null);
    try {
      await onSave({
        title: values.title,
        categoryId: values.categoryId,
        startMinutes: timeToMinutes(values.start),
        endMinutes: timeToMinutes(values.end),
      });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : String(error));
    }
  });

  const valid = isValid && categories.length > 0;
  const canSave = valid && !isSubmitting;

  return (
    <>
      <Group h={56} px={16} align="center" wrap="nowrap" style={{ color: "#ffffff" }}>
        <Text component="h1" fz={20} fw={600} lh={1.3} style={{ margin: 0 }}>
          {mode === "create" ? "New block" : "Edit block"}
        </Text>
      </Group>

      <Box
        component="form"
        id="schedule-block-form"
        onSubmit={(event) => void submit(event)}
        style={{
          flex: 1,
          minHeight: 0,
          paddingInline: 16,
          paddingTop: 8,
          overflow: "hidden",
        }}
      >
        <Stack gap={24}>
          <Stack gap={8}>
            <FieldLabel text="Title" />
            <NameField
              placeholder="e.g. Sleep"
              aria-label="Title"
              error={errors.title?.message}
              {...register("title")}
            />
          </Stack>

          <Group align="flex-start" gap={12} wrap="nowrap">
            <Stack gap={8} style={{ flex: 1 }}>
              <FieldLabel text="Start" />
              <TimeField aria-label="Start" error={errors.start?.message} {...register("start")} />
            </Stack>
            <Stack gap={8} style={{ flex: 1 }}>
              <FieldLabel text="End" />
              <TimeField aria-label="End" error={errors.end?.message} {...register("end")} />
            </Stack>
          </Group>

          <Stack gap={8}>
            <FieldLabel text="Category" />
            {isPending ? (
              <Group justify="center" py={16}>
                <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading categories" />
              </Group>
            ) : categories.length === 0 ? (
              <Box
                style={{
                  border: "1px solid #424242",
                  borderRadius: 12,
                  background: "#000000",
                  padding: "14px 16px",
                }}
              >
                <Text fz={14} lh={1.55} c="#c9c9c9" style={{ margin: 0 }}>
                  No categories yet — create one first, then come back.{" "}
                  <UnstyledButton
                    type="button"
                    onClick={() => goToCategories("new")}
                    style={{
                      color: "#c9c9c9",
                      fontSize: 14,
                      lineHeight: 1.4,
                      textDecoration: "underline",
                      textUnderlineOffset: 3,
                    }}
                  >
                    Create a category
                  </UnstyledButton>
                </Text>
              </Box>
            ) : (
              <>
                <Controller
                  name="categoryId"
                  control={control}
                  render={({ field }) => (
                    <CategorySelect
                      categories={categories}
                      value={field.value}
                      onChange={(value) => {
                        if (value) field.onChange(value);
                      }}
                      onBlur={field.onBlur}
                    />
                  )}
                />
                {errors.categoryId ? (
                  <Text fz={13} c="#f03e3e" style={{ margin: 0 }}>
                    {errors.categoryId.message}
                  </Text>
                ) : null}
                <Group justify="flex-end">
                  <UnstyledButton
                    type="button"
                    onClick={() => goToCategories("list")}
                    style={{
                      color: "#c9c9c9",
                      fontSize: 14,
                      lineHeight: 1.4,
                      textDecoration: "underline",
                      textUnderlineOffset: 3,
                      paddingTop: 2,
                    }}
                  >
                    Manage categories
                  </UnstyledButton>
                </Group>
              </>
            )}
          </Stack>
          {saveError ? (
            <Text fz={14} c="#f03e3e" className="message-enter" style={{ margin: 0 }}>
              Could not save block: {saveError}
            </Text>
          ) : null}
        </Stack>
      </Box>

      <Group
        h={64}
        justify="space-between"
        align="center"
        px={16}
        wrap="nowrap"
        style={{
          background: "#000000",
          borderTop: "1px solid #424242",
          flex: "none",
        }}
      >
        <ActionIcon
          variant="transparent"
          color="#ffffff"
          size={44}
          aria-label="Back"
          onClick={handleBack}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            style={{ width: 22, height: 22, display: "block" }}
            aria-hidden
          >
            <path d={BACK_ICON_PATH} fill="currentColor" />
          </svg>
        </ActionIcon>
        <ActionIcon
          radius={10}
          size={44}
          aria-label="Save block"
          aria-busy={isSubmitting || undefined}
          disabled={!canSave}
          onClick={() => void submit()}
          style={{
            background: valid ? "#ffffff" : "#262626",
            border: "1px solid #424242",
          }}
        >
          {isSubmitting ? (
            <Loader size={18} color="#000000" aria-hidden />
          ) : (
            <svg
              viewBox="0 0 24 24"
              fill="none"
              style={{ width: 24, height: 24, display: "block" }}
              aria-hidden
            >
              <path d={CHECK_ICON_PATH} fill={valid ? "#000000" : "#6b6b6b"} />
            </svg>
          )}
        </ActionIcon>
      </Group>
      <DiscardWarning
        opened={discardOpen}
        onKeepEditing={() => setDiscardOpen(false)}
        onDiscard={() => {
          setDiscardOpen(false);
          onBack();
        }}
      />
    </>
  );
}
