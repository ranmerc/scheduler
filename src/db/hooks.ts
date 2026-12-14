"use client";

import { useQuery } from "@tanstack/react-query";
import {
  listCategories,
  getCategory,
  listTemplateSummaries,
  listBlocksForTemplate,
  getTemplate,
  listSeries,
} from "./queries";
import type { CategoryItem, TemplateBlockItem, TemplateRow, TemplateSummary } from "./types";
import type { SeriesLike } from "./recurrence";

export const queryKeys = {
  categories: ["db", "categories"] as const,
  category: (id: string) => ["db", "categories", id] as const,
  templates: ["db", "templates"] as const,
  template: (id: string) => ["db", "templates", id] as const,
  templateBlocks: (templateId: string) => ["db", "templates", templateId, "blocks"] as const,
  series: ["db", "schedule-series"] as const,
};

export function useCategories(): {
  categories: CategoryItem[];
  isPending: boolean;
  error: Error | null;
} {
  const query = useQuery<CategoryItem[], Error>({
    queryKey: queryKeys.categories,
    queryFn: listCategories,
  });
  return { categories: query.data ?? [], isPending: query.isPending, error: query.error };
}

export function useCategory(id: string | null): {
  category: CategoryItem | null;
  isPending: boolean;
} {
  const query = useQuery<CategoryItem | null, Error>({
    queryKey: queryKeys.category(id ?? ""),
    queryFn: () => getCategory(id ?? ""),
    enabled: id !== null && id.length > 0,
  });
  return { category: query.data ?? null, isPending: query.isPending };
}

export function useTemplateSummaries(): {
  templates: TemplateSummary[];
  isPending: boolean;
  error: Error | null;
} {
  const query = useQuery<TemplateSummary[], Error>({
    queryKey: queryKeys.templates,
    queryFn: listTemplateSummaries,
  });
  return { templates: query.data ?? [], isPending: query.isPending, error: query.error };
}

export function useTemplate(id: string | null): {
  template: TemplateRow | null;
  isPending: boolean;
  error: Error | null;
} {
  const query = useQuery<TemplateRow | null, Error>({
    queryKey: queryKeys.template(id ?? ""),
    queryFn: () => getTemplate(id ?? ""),
    enabled: id !== null && id.length > 0,
  });
  return { template: query.data ?? null, isPending: query.isPending, error: query.error };
}

export function useTemplateBlocks(templateId: string | null): {
  blocks: TemplateBlockItem[];
  isPending: boolean;
} {
  const query = useQuery<TemplateBlockItem[], Error>({
    queryKey: queryKeys.templateBlocks(templateId ?? ""),
    queryFn: () => listBlocksForTemplate(templateId ?? ""),
    enabled: templateId !== null && templateId.length > 0,
  });
  return { blocks: query.data ?? [], isPending: query.isPending };
}

export function useSeries(): {
  series: SeriesLike[];
  isPending: boolean;
  error: Error | null;
} {
  const query = useQuery<SeriesLike[], Error>({
    queryKey: queryKeys.series,
    queryFn: listSeries,
  });
  return { series: query.data ?? [], isPending: query.isPending, error: query.error };
}
