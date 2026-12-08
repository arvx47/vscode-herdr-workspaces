// What closing several picked panes at once does in Herdr (Close Selected in Herdr…). No vscode imports.
import type { Pane, Space, Tab } from '../state/model';

export interface ClosePlan {
  /** The picked panes still in Herdr, in Herdr's order (space, tab, pane). */
  panes: { space: Space; tab: Tab; pane: Pane }[];
  /** Tabs whose every pane is picked: closed as a whole (one call instead of one per pane). */
  tabs: Tab[];
  /** Picked panes in tabs that keep other panes: closed one by one. */
  loose: Pane[];
  /** Spaces left with nothing: Herdr closes a space with its last pane. */
  emptied: Space[];
  agents: number;
  shells: number;
}

export function closePlan(spaces: Space[], ids: Iterable<string>): ClosePlan {
  const want = new Set(ids);
  const plan: ClosePlan = { panes: [], tabs: [], loose: [], emptied: [], agents: 0, shells: 0 };
  for (const space of spaces) {
    let kept = false;
    for (const tab of space.tabs) {
      const picked = tab.panes.filter((p) => want.has(p.id));
      for (const pane of picked) {
        plan.panes.push({ space, tab, pane });
        if (pane.isAgent) {
          plan.agents++;
        } else {
          plan.shells++;
        }
      }
      if (picked.length && picked.length === tab.panes.length) {
        plan.tabs.push(tab);
      } else {
        plan.loose.push(...picked);
        if (tab.panes.length) {
          kept = true;
        }
      }
    }
    if (!kept && space.tabs.some((t) => t.panes.some((p) => want.has(p.id)))) {
      plan.emptied.push(space);
    }
  }
  return plan;
}
