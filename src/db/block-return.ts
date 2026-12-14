// Return-to-block-editor support: when the block editor sends the user to
// categories (manage / create), the draft is stashed and restored on return
// via history.back() so the block form (and its URL) is exactly as left.
export type BlockDraftReturn = {
  values: { title: string; start: string; end: string; categoryId: string };
  mode: "create" | "edit";
  blockId?: string;
};

const KEY = "scheduler.blockDraftReturn";

export function stashBlockDraft(draft: BlockDraftReturn): void {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Best-effort; navigation still works without restore.
  }
}

export function takeBlockDraft(): BlockDraftReturn | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    sessionStorage.removeItem(KEY);
    return JSON.parse(raw) as BlockDraftReturn;
  } catch {
    return null;
  }
}

export function hasBlockDraft(): boolean {
  try {
    return sessionStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}
