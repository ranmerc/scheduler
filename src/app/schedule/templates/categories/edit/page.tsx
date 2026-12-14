"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { Box, Group, Loader } from "@mantine/core";
import { queryKeys, useCategory } from "@/db/hooks";
import { updateCategory } from "@/db/mutations";
import { hasBlockDraft } from "@/db/block-return";
import NotFoundScreen from "@/components/schedule/not-found-screen";
import ScreenShell from "@/components/schedule/screen-shell";
import CategoryEditor from "../category-editor";

// Edit category (/schedule/templates/categories/edit?id=sleep): prefilled
// name/hex, heading is the category name. Query param (not [id]) because the
// app uses output:"export" and categories live in the local database.
function EditCategoryContent() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  const router = useRouter();
  const queryClient = useQueryClient();
  const returnToBlock = searchParams.get("returnTo") === "block" && hasBlockDraft();
  const exit = () => {
    if (returnToBlock) router.back();
    else router.push("/schedule/templates/categories");
  };
  const { category, isPending } = useCategory(id);

  if (!id || (!category && !isPending)) {
    return <NotFoundScreen message="Category not found." onBack={exit} />;
  }

  if (!category) {
    return (
      <Box px={16} py={24}>
        <Group justify="center" py={32}>
          <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading category" />
        </Group>
      </Box>
    );
  }

  return (
    <CategoryEditor
      mode="edit"
      heading={category.name}
      initialValues={{ name: category.name, hex: category.hex }}
      onSave={async (values) => {
        await updateCategory(category.id, values);
        await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
        exit();
      }}
      onBack={exit}
    />
  );
}

export default function EditCategoryPage() {
  return (
    <ScreenShell>
      <Suspense fallback={null}>
        <EditCategoryContent />
      </Suspense>
    </ScreenShell>
  );
}
