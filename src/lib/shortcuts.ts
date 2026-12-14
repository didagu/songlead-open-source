export const SEARCH_SHORTCUT_KEY = '/';

interface EventTargetLike {
  tagName?: string;
  isContentEditable?: boolean;
}

/** True when the shortcut target is a field the user can type into. */
export function isEditableTarget(target: unknown): boolean {
  if (typeof target !== 'object' || target === null) return false;
  const el = target as EventTargetLike;
  if (el.isContentEditable) return true;
  return ['input', 'textarea', 'select'].includes((el.tagName ?? '').toLowerCase());
}

interface ShortcutEvent {
  key: string;
  metaKey?: boolean;
  ctrlKey?: boolean;
  altKey?: boolean;
}

/** Whether `/` should open Search: no modifiers, not typing in a field, no dialog open. */
export function shouldOpenSearch(
  event: ShortcutEvent,
  { target, dialogOpen = false }: { target?: unknown; dialogOpen?: boolean } = {},
): boolean {
  if (event.key !== SEARCH_SHORTCUT_KEY) return false;
  if (event.metaKey || event.ctrlKey || event.altKey) return false;
  if (dialogOpen) return false;
  return !isEditableTarget(target);
}
