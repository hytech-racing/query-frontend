export type FileId = string;
export type ClickModifiers = { toggle: boolean; range: boolean };

export type Selection =
  | { kind: "none" }
  | { kind: "single"; id: FileId }
  | {
      kind: "multi";
      ids: readonly [FileId, FileId, ...FileId[]];
      anchor: FileId;
    };

export type SelectionAction =
  | {
      type: "rowClick";
      id: FileId;
      modifiers: ClickModifiers;
      order: readonly FileId[];
    }
  | { type: "clear" };

export const EMPTY_SELECTION: Selection = { kind: "none" };

function toMulti(ids: FileId[], anchor: FileId): Selection {
  return { kind: "multi", ids: ids as [FileId, FileId, ...FileId[]], anchor };
}

// Ids missing from the loaded order keep their relative position at the end.
function sortByOrder(
  ids: readonly FileId[],
  order: readonly FileId[],
): FileId[] {
  const positions = new Map<FileId, number>();
  order.forEach((id, index) => {
    if (!positions.has(id)) positions.set(id, index);
  });
  return [...ids].sort(
    (a, b) =>
      (positions.get(a) ?? Number.MAX_SAFE_INTEGER) -
      (positions.get(b) ?? Number.MAX_SAFE_INTEGER),
  );
}

function plainSelect(state: Selection, id: FileId): Selection {
  if (state.kind === "single" && state.id === id) return EMPTY_SELECTION;
  return { kind: "single", id };
}

function toggleSelect(
  state: Selection,
  id: FileId,
  order: readonly FileId[],
): Selection {
  if (state.kind === "none") return { kind: "single", id };

  if (state.kind === "single") {
    if (state.id === id) return EMPTY_SELECTION;
    return toMulti(sortByOrder([state.id, id], order), id);
  }

  if (state.ids.includes(id)) {
    const remaining = sortByOrder(
      state.ids.filter((selectedId) => selectedId !== id),
      order,
    );
    if (remaining.length === 0) return EMPTY_SELECTION;
    if (remaining.length === 1) return { kind: "single", id: remaining[0] };
    const anchor = remaining.includes(state.anchor)
      ? state.anchor
      : remaining[0];
    return toMulti(remaining, anchor);
  }

  return toMulti(sortByOrder([...state.ids, id], order), id);
}

function rangeSelect(
  state: Selection,
  id: FileId,
  order: readonly FileId[],
): Selection {
  if (state.kind === "none") return { kind: "single", id };

  const anchor = state.kind === "single" ? state.id : state.anchor;
  const anchorIndex = order.indexOf(anchor);
  const clickedIndex = order.indexOf(id);
  // A stale anchor can't form a range, so the click stands alone.
  if (anchorIndex === -1 || clickedIndex === -1) return { kind: "single", id };

  const start = Math.min(anchorIndex, clickedIndex);
  const end = Math.max(anchorIndex, clickedIndex);
  const ids = order.slice(start, end + 1);
  if (ids.length === 1) return { kind: "single", id };
  return toMulti(ids, anchor);
}

export function selectionReducer(
  state: Selection,
  action: SelectionAction,
): Selection {
  if (action.type === "clear") return EMPTY_SELECTION;

  if (action.modifiers.range) {
    return rangeSelect(state, action.id, action.order);
  }
  if (action.modifiers.toggle) {
    return toggleSelect(state, action.id, action.order);
  }
  return plainSelect(state, action.id);
}

export function isSelected(selection: Selection, id: FileId): boolean {
  if (selection.kind === "single") return selection.id === id;
  if (selection.kind === "multi") return selection.ids.includes(id);
  return false;
}

export function selectionCount(selection: Selection): number {
  if (selection.kind === "single") return 1;
  if (selection.kind === "multi") return selection.ids.length;
  return 0;
}

export function getSelectedRecords(
  selection: Selection,
  rows: readonly MCAPFileInformation[],
): MCAPFileInformation[] {
  if (selection.kind === "none") return [];
  const ids = selection.kind === "single" ? [selection.id] : selection.ids;
  const wanted = new Set(ids);
  return rows.filter((row) => wanted.has(row.id));
}
