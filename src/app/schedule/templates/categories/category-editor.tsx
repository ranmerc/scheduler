"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ActionIcon, Box, Group, Loader, Stack, Text } from "@mantine/core";
import DiscardWarning from "@/components/schedule/discard-warning";
import { Controller, useForm } from "react-hook-form";
import ColorSwatchGrid from "@/components/schedule/color-swatch-grid";
import CustomColorPicker from "@/components/schedule/custom-color-picker";
import FieldLabel from "@/components/schedule/field-label";
import NameField from "@/components/schedule/name-field";
import {
  categorySchema,
  normalizeHex,
  type CategoryValues,
} from "@/components/schedule/category-schema";

type CategoryEditorProps = {
  mode: "create" | "edit";
  initialValues: CategoryValues;
  heading: string;
  onSave: (values: CategoryValues) => Promise<void> | void;
  onBack: () => void;
};

const BACK_ICON_PATH = "M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z";
const CHECK_ICON_PATH = "M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41z";

// Create/edit one category (/schedule/templates/categories/new and .../[id]/edit).
// Name + preset color grid + custom ColorPicker/hex. Save/back return to listing;
// back discards. Create heading is "New category"; edit heading is the name.
export default function CategoryEditor({
  mode,
  initialValues,
  heading,
  onSave,
  onBack,
}: CategoryEditorProps) {
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid, isDirty, isSubmitting },
  } = useForm<CategoryValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: initialValues,
    mode: "onChange",
  });
  const [discardOpen, setDiscardOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const submit = handleSubmit(async (values) => {
    setSaveError(null);
    try {
      await onSave({ ...values, hex: normalizeHex(values.hex) });
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : String(error));
    }
  });

  const handleBack = () => {
    if (isDirty) setDiscardOpen(true);
    else onBack();
  };

  return (
    <>
      <Group h={56} px={16} align="center" wrap="nowrap" style={{ color: "#ffffff" }}>
        <Text component="h1" fz={20} fw={600} lh={1.3} style={{ margin: 0 }}>
          {mode === "create" ? "New category" : heading}
        </Text>
      </Group>

      <Box
        component="form"
        id="category-form"
        onSubmit={(event) => void submit(event)}
        style={{
          flex: 1,
          minHeight: 0,
          paddingInline: 16,
          paddingTop: 8,
          paddingBottom: 24,
          overflowY: "auto",
        }}
      >
        <Stack gap={24}>
          <Stack gap={8}>
            <FieldLabel text="Name" />
            <NameField
              placeholder="e.g. Sleep"
              aria-label="Category name"
              error={errors.name?.message}
              {...register("name")}
            />
          </Stack>

          <Stack gap={8}>
            <FieldLabel text="Color" />
            <Controller
              name="hex"
              control={control}
              render={({ field }) => (
                <ColorSwatchGrid value={field.value} onChange={field.onChange} />
              )}
            />
          </Stack>

          <Stack gap={12}>
            <FieldLabel text="Custom" />
            <Controller
              name="hex"
              control={control}
              render={({ field }) => (
                <CustomColorPicker
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.hex?.message}
                />
              )}
            />
          </Stack>
          {saveError ? (
            <Text fz={14} c="#f03e3e" className="message-enter" style={{ margin: 0 }}>
              Could not save category: {saveError}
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
          aria-label="Save category"
          aria-busy={isSubmitting || undefined}
          disabled={!isValid || isSubmitting}
          onClick={() => void submit()}
          style={{
            background: !isValid ? "#262626" : "#ffffff",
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
              <path d={CHECK_ICON_PATH} fill={!isValid ? "#6b6b6b" : "#000000"} />
            </svg>
          )}
        </ActionIcon>
      </Group>
      <DiscardWarning
        kind="category"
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
