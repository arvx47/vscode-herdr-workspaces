// What Close Selected in Herdr… closes (src/commands/closePlan.ts).
import * as assert from 'assert';
import { closePlan } from '../commands/closePlan';
import type { Pane, Space, Tab } from '../state/model';

const pane = (id: string, isAgent = false): Pane => ({ id, tabId: '', workspaceId: '', terminalId: id, label: id, isAgent, focused: false }) as Pane;
const tab = (id: string, panes: Pane[]): Tab => ({ id, workspaceId: '', label: id, panes: panes.map((p) => ({ ...p, tabId: id })) });
const space = (id: string, tabs: Tab[]): Space => ({ id, label: id, tabs, focused: false, agents: [], counts: {} as Space['counts'], tokens: {} });

const spaces = [
  space('w1', [tab('w1:t1', [pane('w1:p1', true), pane('w1:p2')]), tab('w1:t2', [pane('w1:p3')])]),
  space('w2', [tab('w2:t1', [pane('w2:p1', true)])]),
];

// A whole tab closes as one; a pane in a tab that keeps others closes alone; the space keeps a tab, so it stays
let plan = closePlan(spaces, ['w1:p2', 'w1:p3', 'gone']);
assert.deepStrictEqual(plan.tabs.map((t) => t.id), ['w1:t2']);
assert.deepStrictEqual(plan.loose.map((p) => p.id), ['w1:p2']);
assert.deepStrictEqual(plan.emptied, []);
assert.deepStrictEqual([plan.agents, plan.shells, plan.panes.length], [0, 2, 2], 'a pane no longer in Herdr is skipped');
console.log('✓ close plan: whole tabs as one, the rest pane by pane, gone panes skipped');

// Every pane of a space picked: its tabs close, and the space is named as closing with them
plan = closePlan(spaces, ['w1:p1', 'w1:p2', 'w1:p3', 'w2:p1']);
assert.deepStrictEqual(plan.tabs.map((t) => t.id), ['w1:t1', 'w1:t2', 'w2:t1']);
assert.deepStrictEqual(plan.loose, []);
assert.deepStrictEqual(plan.emptied.map((s) => s.id), ['w1', 'w2']);
assert.deepStrictEqual([plan.agents, plan.shells], [2, 2]);
console.log('✓ close plan: spaces left empty are named');

// Nothing picked, nothing closes
plan = closePlan(spaces, []);
assert.deepStrictEqual([plan.panes.length, plan.tabs.length, plan.emptied.length], [0, 0, 0]);
console.log('✓ close plan: nothing picked');
