"use client";

import { Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Box, Group, Loader, Stack, Text } from "@mantine/core";
import { hasBlockDraft } from "@/db/block-return";
import CategoryCard from "@/components/schedule/category-card";
import ListingBottomBar from "@/components/schedule/listing-bottom-bar";
import TemplatesTopBar from "@/components/schedule/templates-top-bar";
import { useCategories } from "@/db/hooks";
import ScreenShell from "@/components/schedule/screen-shell";
import { LoadingScreen } from "@/components/ui/loading";

// Categories listing (/schedule/templates/categories): heading + plus
// (→ /new), rows = swatch + name + chevron (→ edit), bottom back bar (→ home).
function CategoriesListingInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnToBlock = searchParams.get("returnTo") === "block" && hasBlockDraft();
  const { categories, isPending, error } = useCategories();

  const exit = () => {
    if (returnToBlock) router.back();
    else router.push("/", { transitionTypes: ["nav-back"] });
  };

  return (
    <ScreenShell>
      <TemplatesTopBar
        title="Categories"
        addLabel="New category"
        onAdd={() =>
          router.push(
            returnToBlock
              ? "/schedule/templates/categories/new?returnTo=block"
              : "/schedule/templates/categories/new",
            { transitionTypes: ["nav-forward"] },
          )
        }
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
            <Loader type="dots" color="#ffffff" size="lg" aria-label="Loading categories" />
          </Group>
        ) : error ? (
          <Text fz={15} c="#f03e3e" className="message-enter" style={{ margin: 0 }}>
            Could not load categories: {error.message}
          </Text>
        ) : categories.length === 0 ? (
          <Text fz={15} c="#c9c9c9" className="screen-reveal" style={{ margin: 0 }}>
            No categories yet. Tap + to create one.
          </Text>
        ) : (
          <Stack gap={12} className="stagger-list screen-reveal">
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                name={category.name}
                hex={category.hex}
                onClick={() =>
                  router.push(
                    `/schedule/templates/categories/edit?id=${category.id}${returnToBlock ? "&returnTo=block" : ""}`,
                    { transitionTypes: ["nav-forward"] },
                  )
                }
              />
            ))}
          </Stack>
        )}
      </Box>
      <ListingBottomBar onBack={exit} />
    </ScreenShell>
  );
}

export default function CategoriesListing() {
  return (
    <Suspense fallback={<LoadingScreen label="Loading categories" />}>
      <CategoriesListingInner />
    </Suspense>
  );
}
