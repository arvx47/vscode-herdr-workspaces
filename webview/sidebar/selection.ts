// Rows picked for a right-click action on several panes at once: Cmd/Ctrl+click adds or removes a row, Shift+click
// picks every row from the last one clicked, a plain click (or Esc) clears it. The right-click menu of a selected row,
// with two or more picked, acts on all of them (data-vscode-context `paneIds`, webviewSection `panes`).
import { useSyncExternalStore } from 'react';

let picked: ReadonlySet<string> = new Set();
let anchor: string | undefined;
const listeners = new Set<() => void>();

function set(next: ReadonlySet<string>) {
  picked = next;
  for (const l of listeners) {
    l();
  }
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** The picked pane ids (the same object until it changes). */
export function useSelection(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, () => picked);
}

/** The pane ids of the rows in the Spaces section, top to bottom (not their copies in Needs you). */
function rowOrder(): string[] {
  return [...document.querySelectorAll<HTMLElement>('[data-pane]')].filter((r) => !r.closest('.attention')).map((r) => r.dataset.pane ?? '');
}

/** Cmd/Ctrl+click: add or remove one row. */
export function toggle(id: string) {
  const next = new Set(picked);
  if (next.has(id)) {
    next.delete(id);
  } else {
    next.add(id);
  }
  anchor = id;
  set(next);
}

/** Shift+click: every row from the last one clicked to this one, added to what's picked. */
export function extend(id: string) {
  const order = rowOrder();
  const from = order.indexOf(anchor ?? '');
  const to = order.indexOf(id);
  if (from < 0 || to < 0) {
    toggle(id);
    return;
  }
  const next = new Set(picked);
  for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
    next.add(order[i]);
  }
  set(next);
}

/** A plain click: start over from this row (nothing picked, this row the start of the next Shift+click). */
export function clear(id?: string) {
  anchor = id;
  if (picked.size) {
    set(new Set());
  }
}

// Esc anywhere in the sidebar drops the picked rows. On the document, not a row: a Cmd/Shift+click on a row doesn't
// move the keyboard focus to it, so the key would never reach a row's own handler.
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && picked.size) {
    e.preventDefault();
    clear();
  }
});

/** Drop panes that are gone. */
export function keepOnly(ids: Set<string>) {
  const next = [...picked].filter((id) => ids.has(id));
  if (next.length !== picked.size) {
    set(new Set(next));
  }
}

/** A click with Shift, Cmd or Ctrl picks rows instead of opening one; true when it did. */
export function pickClick(id: string, e: { shiftKey: boolean; metaKey: boolean; ctrlKey: boolean } | undefined): boolean {
  if (e?.shiftKey) {
    extend(id);
    return true;
  }
  if (e?.metaKey || e?.ctrlKey) {
    toggle(id);
    return true;
  }
  clear(id);
  return false;
}
