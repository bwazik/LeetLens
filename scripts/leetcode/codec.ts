/**
 * The codec on LeetCode's own type names (plan section 5.4). Every parameter and
 * return type in `metaData` is a string such as "integer[][]". One table says how
 * each is read from text, and a type that is not in it stops the run with
 * `needs-facts` instead of being guessed.
 */

/** Why a run stops before any model is asked: the owner has to supply or confirm facts. */
export class NeedsFacts extends Error {
  constructor(
    readonly reason: string,
    message: string,
  ) {
    super(message);
    this.name = "NeedsFacts";
  }
}

export type LcType = string;

interface Scalar {
  read(text: string, type: string): unknown;
}

const integer: Scalar = {
  read(text, type) {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "number" || !Number.isInteger(value))
      throw new Error("not an integer: " + text);
    if (!Number.isSafeInteger(value))
      throw new NeedsFacts("long-too-big", type + " " + text + " is beyond 2^53, out of v1");
    return value;
  },
};
const double: Scalar = {
  read(text) {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "number") throw new Error("not a number: " + text);
    return value;
  },
};
const boolean: Scalar = {
  read(text) {
    if (text !== "true" && text !== "false") throw new Error("not a boolean: " + text);
    return text === "true";
  },
};
const string: Scalar = {
  read(text) {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "string") throw new Error("not a string: " + text);
    return value;
  },
};
const character: Scalar = {
  read(text) {
    const value = string.read(text, "string") as string;
    if (Array.from(value).length !== 1) throw new Error("not one character: " + text);
    return value;
  },
};

/** The element types a list or array may hold. */
const SCALARS: Record<string, Scalar> = {
  integer,
  long: integer,
  double,
  boolean,
  string,
  character,
};

/**
 * Types the codec can read but v1 cannot build a walk for: the harness needs nodes,
 * an in-place result, or an operation list. They parse as plain arrays, and facts
 * stop with `needs-facts` before a draft.
 */
export const OUT_OF_V1: Record<string, string> = {
  ListNode: "linked lists need a node harness (extra inputs such as pos are not in metaData)",
  TreeNode: "trees are an M8 kind",
  void: "an in-place result compares the mutated argument, which is a v2 shape",
};

/** The element type of "integer[]" or "list<integer>", or undefined when the type is not a list. */
function elementOf(type: string): string | undefined {
  if (type.endsWith("[]")) return type.slice(0, -2);
  const list = /^list<(.+)>$/.exec(type);
  return list ? list[1] : undefined;
}

/** Is this type one the codec knows, however deeply nested? */
export function isKnownType(type: LcType): boolean {
  if (type in SCALARS || type in OUT_OF_V1) return true;
  const element = elementOf(type);
  return element !== undefined && isKnownType(element) && !(element in OUT_OF_V1);
}

function readTyped(value: unknown, type: string): unknown {
  const element = elementOf(type);
  if (element !== undefined) {
    if (!Array.isArray(value)) throw new Error("expected an array for " + type);
    return value.map((item) => readTyped(item, element));
  }
  const scalar = SCALARS[type];
  if (scalar) return scalar.read(JSON.stringify(value), type);
  return value;
}

/** True when the type holds a node or in-place shape that v1 cannot walk. */
export function outOfV1Reason(type: LcType): string | undefined {
  if (type in OUT_OF_V1) return OUT_OF_V1[type];
  const element = elementOf(type);
  return element === undefined ? undefined : outOfV1Reason(element);
}

/**
 * Read one value of `type` from its text, as it appears on an `exampleTestcases` line
 * or after "Output:". Throws NeedsFacts for an unknown type and for text that does not
 * fit the type.
 */
export function parseValue(type: LcType, text: string): unknown {
  if (!isKnownType(type))
    throw new NeedsFacts("unknown-type", "the codec has no rule for LeetCode type " + type);
  const trimmed = text.trim();
  try {
    if (type in OUT_OF_V1) return JSON.parse(trimmed);
    const element = elementOf(type);
    if (element !== undefined) return readTyped(JSON.parse(trimmed), type);
    return SCALARS[type].read(trimmed, type);
  } catch (error) {
    if (error instanceof NeedsFacts) throw error;
    throw new NeedsFacts(
      "bad-value",
      "could not read " +
        JSON.stringify(trimmed.slice(0, 80)) +
        " as " +
        type +
        ": " +
        String((error as Error).message),
    );
  }
}
