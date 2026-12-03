import { motion } from "motion/react";
import { useMotionConfig } from "../../lib/motion";

export interface GroupMemberSpec {
  /** The node's own label, as the code names it. */
  label: string;
  /** "member" | "current" | "cycle", or "" for plain. */
  state: string;
}

export interface GroupSpec {
  /** The root's label; two nodes are in the same set when their group id is equal. */
  id: string;
  /** The root, printed on the box. */
  label: string;
  members: GroupMemberSpec[];
}

export interface GroupsViewProps {
  viewId: string;
  label: string;
  hint?: string;
  groups: GroupSpec[];
  instant?: boolean;
  delay?: number;
}

/**
 * Sets, drawn as boxes with their members inside.
 *
 * This is what a union-find is for, so it is what the picture shows: two nodes
 * are connected when their chips are in the same box. A union merges two boxes
 * into one, and the edge that would join two chips already in one box is the
 * edge that closes a loop - the box it lands in is marked rather than explained.
 */
export function GroupsView({ viewId, label, hint, groups, instant, delay = 0 }: GroupsViewProps) {
  const { spring } = useMotionConfig(instant, delay);

  const head = (
    <div className="region__head mb-3">
      <span className="label">{label}</span>
      {hint ? <span className="hint">{hint}</span> : null}
    </div>
  );

  if (groups.length === 0) {
    return (
      <div className="min-w-0">
        {head}
        <div className="groups-empty">no sets</div>
      </div>
    );
  }

  return (
    <div className="min-w-0">
      {head}
      <div className="groups" data-testid={"groups-" + viewId} role="img" aria-label={label}>
        {groups.map((group) => {
          const cycle = group.members.some((member) => member.state === "cycle");
          return (
            <motion.div
              key={group.id}
              layout
              transition={spring}
              className={"group" + (cycle ? " group--cycle" : "")}
              data-testid={"group-" + group.id}
            >
              <span className="group__head">set {group.label}</span>
              <span className="group__members">
                {group.members.map((member) => (
                  <span
                    key={member.label}
                    className={
                      "group__chip" + (member.state ? " group__chip--" + member.state : "")
                    }
                    data-state={member.state}
                  >
                    {member.label}
                  </span>
                ))}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
