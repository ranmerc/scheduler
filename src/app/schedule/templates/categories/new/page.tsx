"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { EVENT_COLORS } from "@/components/schedule/time-block";
import { createCategory } from "@/db/mutations";
import { queryKeys } from "@/db/hooks";
import { hasBlockDraft } from "@/db/block-return";
import ScreenShell from "@/components/schedule/screen-shell";
import { LoadingContent } from "@/components/ui/loading";
import CategoryEditor from "../category-editor";

function NewCategoryContent() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const returnToBlock = searchParams.get("returnTo") === "block" && hasBlockDraft();

  const exit = () => {
    if (returnToBlock) router.back();
    else router.push("/schedule/templates/categories", { transitionTypes: ["nav-back"] });
  };

  return (
    <CategoryEditor
      mode="create"
      heading="New category"
      initialValues={{ name: "", hex: EVENT_COLORS.indigo.bg.toUpperCase() }}
      onSave={async (values) => {
        await createCategory(values);
        await queryClient.invalidateQueries({ queryKey: queryKeys.categories });
        exit();
      }}
      onBack={exit}
    />
  );
}

export default function NewCategoryPage() {
  return (
    <ScreenShell>
      <Suspense fallback={<LoadingContent label="Loading category" />}>
        <NewCategoryContent />
      </Suspense>
    </ScreenShell>
  );
}
