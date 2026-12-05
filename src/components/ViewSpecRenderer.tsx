/**
 * Turns a plan's view list into components.
 *
 * This file knows about view kinds, never about a specific problem: every name
 * on screen comes from the plan. Add a kind here and in plan.ts, and any plan
 * can use it.
 */
import { renderValue, toItems, toNodes, type Step, type ViewIdentity } from "../lib/trace";
import type { ViewSpec } from "../lib/plan";
import { ArrayView } from "./views/ArrayView";
import { QueueView } from "./views/QueueView";
import { ScalarCard } from "./views/ScalarCard";
import { StackView } from "./views/StackView";
import { HeapView } from "./views/HeapView";
import { LinkedView } from "./views/LinkedView";
import { MapView } from "./views/MapView";
import { TreeView, type TreeNodeSpec } from "./views/TreeView";
import { GraphView } from "./views/GraphView";
import { GridView } from "./views/GridView";
import { GroupsView, type GroupSpec } from "./views/GroupsView";
import { TrieView } from "./views/TrieView";

export interface ViewSpecRendererProps {
  view: ViewSpec;
  step: Step;
  instant?: boolean;
  delay?: number;
  pulseToken?: number;
}

function tonesOf(step: Step, source: string | undefined): string[] | undefined {
  if (!source) return undefined;
  const value = step.vars[source];
  if (!value || value.t !== "arr") return undefined;
  return Array.from(value.items, (item) => (item && item.t === "str" ? item.v : ""));
}

function numbersOf(step: Step, source: string | undefined): number[] {
  if (!source) return [];
  const value = step.vars[source];
  if (!value || value.t !== "arr") return [];
  return Array.from(value.items, (item) => (item && item.t === "num" ? item.v : -1));
}

function numberOf(step: Step, source: string | undefined): number {
  if (!source) return -1;
  const value = step.vars[source];
  return value && value.t === "num" ? value.v : -1;
}

function stringsOf(step: Step, source: string | undefined): string[] {
  if (!source) return [];
  const value = step.vars[source];
  if (!value || value.t !== "arr") return [];
  return Array.from(value.items, (item) =>
    item && item.t === "str" ? item.v : item && item.t === "num" ? String(item.v) : "",
  );
}

function itemsWithIds(
  step: Step,
  source: string,
  idsSource?: string,
  identity: ViewIdentity = "slot",
) {
  const items = toItems(step.vars[source], identity);
  const ids = idsSource ? stringsOf(step, idsSource) : [];
  if (ids.length !== items.length) return items;
  return items.map((item, index) => ({ ...item, id: ids[index] || item.id }));
}

function indexOf(step: Step, source: string | undefined): number {
  if (!source) return -1;
  const value = step.vars[source];
  return value && value.t === "num" ? value.v : -1;
}

export function ViewSpecRenderer({
  view,
  step,
  instant,
  delay,
  pulseToken,
}: ViewSpecRendererProps) {
  const value = step.vars[view.source];

  if (view.kind === "array") {
    return (
      <div className="view-full">
        <div className="label mb-2">{view.label}</div>
        <ArrayView
          viewId={view.id}
          items={toItems(value, view.identity)}
          pointers={view.pointers?.map((pointer) => ({
            name: pointer.name,
            index: indexOf(step, pointer.indexSource),
          }))}
          tones={tonesOf(step, view.tonesSource)}
          instant={instant}
          delay={delay}
          pulseToken={pulseToken}
        />
      </div>
    );
  }

  if (view.kind === "tree") {
    const values = numbersOf(step, view.source);
    const left = numbersOf(step, view.leftSource);
    const right = numbersOf(step, view.rightSource);
    const status = stringsOf(step, view.statusSource);
    const nodes: TreeNodeSpec[] = values.map((value, index) => ({
      id: "n" + String(index),
      value,
      left: left[index] ?? -1,
      right: right[index] ?? -1,
      status: status[index] ?? "",
    }));
    const root = indexOf(step, view.rootSource);
    return (
      <div className="view-full">
        <TreeView
          viewId={view.id}
          label={view.label}
          hint={view.hint}
          nodes={nodes}
          root={root}
          instant={instant}
          delay={delay}
        />
      </div>
    );
  }

  if (view.kind === "graph") {
    const labels = stringsOf(step, view.source);
    const columns = numbersOf(step, view.columnSource);
    const degrees = numbersOf(step, view.degreeSource);
    const states = stringsOf(step, view.statesSource);
    const nodes = labels.map((label, index) => ({
      id: "c" + String(index),
      label,
      column: columns[index] ?? 0,
      degree: degrees.length === labels.length ? degrees[index] : -1,
      status: states[index] ?? "",
    }));
    const edges = stringsOf(step, view.edgesSource).flatMap((spec) => {
      const [from, to] = spec.split(">");
      if (from === undefined || to === undefined) return [];
      return [{ from: "c" + from, to: "c" + to }];
    });
    return (
      <div className="view-full">
        <GraphView
          viewId={view.id}
          label={view.label}
          hint={view.hint}
          nodes={nodes}
          edges={edges}
          instant={instant}
          delay={delay}
        />
      </div>
    );
  }

  if (view.kind === "grid") {
    const values = stringsOf(step, view.source);
    const states = stringsOf(step, view.statesSource);
    const pairs = (view.pairsSource ? stringsOf(step, view.pairsSource) : []).flatMap((spec) => {
      const [from, to] = spec.split(">");
      if (from === undefined || to === undefined) return [];
      return [[Number(from), Number(to)] as [number, number]];
    });
    return (
      <div className="view-full">
        <GridView
          viewId={view.id}
          label={view.label}
          hint={view.hint}
          columns={numberOf(step, view.columnsSource)}
          cells={values.map((value, index) => ({ value, status: states[index] ?? "" }))}
          pairs={pairs}
          instant={instant}
          delay={delay}
        />
      </div>
    );
  }

  if (view.kind === "groups") {
    const labels = stringsOf(step, view.source);
    const roots = stringsOf(step, view.rootSource);
    const states = stringsOf(step, view.statesSource);
    const groups: GroupSpec[] = [];
    labels.forEach((label, index) => {
      const root = roots[index] ?? label;
      let group = groups.find((found) => found.id === root);
      if (!group) {
        group = { id: root, label: root, members: [] };
        groups.push(group);
      }
      group.members.push({ label, state: states[index] ?? "" });
    });
    return (
      <div className="view-full">
        <GroupsView
          viewId={view.id}
          label={view.label}
          hint={view.hint}
          groups={groups}
          instant={instant}
          delay={delay}
        />
      </div>
    );
  }

  if (view.kind === "trie") {
    const chars = stringsOf(step, view.source);
    const parents = numbersOf(step, view.parentSource);
    const ends = stringsOf(step, view.endsSource);
    const states = stringsOf(step, view.statesSource);
    const nodes = chars.map((ch, index) => ({
      id: "t" + String(index),
      ch,
      parent: parents[index] ?? -1,
      ends: ends[index] === "1",
      status: states[index] ?? "",
    }));
    return (
      <div className="view-full">
        <TrieView
          viewId={view.id}
          label={view.label}
          hint={view.hint}
          nodes={nodes}
          instant={instant}
          delay={delay}
        />
      </div>
    );
  }

  if (view.kind === "queue") {
    return (
      <QueueView
        viewId={view.id}
        label={view.label}
        hint={view.hint}
        items={itemsWithIds(step, view.source, view.idsSource, view.identity)}
        instant={instant}
        delay={delay}
      />
    );
  }

  if (view.kind === "map") {
    return (
      <MapView
        viewId={view.id}
        label={view.label}
        hint={view.hint}
        nodes={toNodes(value, view.statesSource ? step.vars[view.statesSource] : undefined)}
        shape={view.shape ?? "map"}
        instant={instant}
        delay={delay}
      />
    );
  }

  if (view.kind === "linked") {
    const nodes = numbersOf(step, view.source).map((entry, index) => ({
      id: "n" + String(index),
      label: String(entry),
    }));
    const next = numbersOf(step, view.nextSource);
    return (
      <LinkedView
        viewId={view.id}
        label={view.label}
        hint={view.hint}
        nodes={nodes}
        next={next}
        pointers={view.pointers?.map((pointer) => ({
          name: pointer.name,
          index: numberOf(step, pointer.indexSource),
        }))}
        actor={view.actor}
        instant={instant}
        delay={delay}
      />
    );
  }

  if (view.kind === "heap") {
    return (
      <HeapView
        viewId={view.id}
        label={view.label}
        hint={view.hint}
        values={numbersOf(step, view.source)}
        size={numberOf(step, view.sizeSource)}
        states={view.statesSource ? stringsOf(step, view.statesSource) : []}
        instant={instant}
        delay={delay}
      />
    );
  }

  if (view.kind === "stack") {
    return (
      <StackView
        viewId={view.id}
        label={view.label}
        items={toItems(value)}
        hint={view.hint}
        instant={instant}
        delay={delay}
        pulseToken={pulseToken}
      />
    );
  }

  return (
    <ScalarCard
      label={view.label}
      value={value === undefined ? "" : renderValue(value)}
      hint={view.hint}
      emphasis={view.emphasis}
      instant={instant}
      delay={delay}
      pulseToken={pulseToken}
    />
  );
}
