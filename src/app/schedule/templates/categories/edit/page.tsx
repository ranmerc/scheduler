"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys, useCategory } from "@/db/hooks";
import { updateCategory } from "@/db/mutations";
import { hasBlockDraft } from "@/db/block-return";
import NotFoundScreen from "@/components/schedule/not-found-screen";
import ScreenShell from "@/components/schedule/screen-shell";
import { LoadingContent } from "@/components/ui/loading";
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
    else router.push("/schedule/templates/categories", { transitionTypes: ["nav-back"] });
  };
  const { category, isPending } = useCategory(id);

  if (!id || (!category && !isPending)) {
    return <NotFoundScreen message="Category not found." onBack={exit} />;
  }

  if (!category) {
    return <LoadingContent label="Loading category" />;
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
      <Suspense fallback={<LoadingContent label="Loading category" />}>
        <EditCategoryContent />
      </Suspense>
    </ScreenShell>
  );
}
