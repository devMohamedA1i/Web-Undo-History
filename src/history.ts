export interface Patch {
  path: string[];
  before: unknown;
  after: unknown;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function diffObjects(before: unknown, after: unknown, path: string[] = []): Patch[] {
  if (Object.is(before, after)) return [];
  if (Array.isArray(before) && Array.isArray(after)) {
    if (before.length !== after.length || before.some((v, i) => !Object.is(v, after[i]))) {
      return [{ path, before, after }];
    }
    return [];
  }
  if (isPlainObject(before) && isPlainObject(after)) {
    const patches: Patch[] = [];
    const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
    for (const key of keys) {
      patches.push(...diffObjects(before[key], after[key], [...path, key]));
    }
    return patches;
  }
  return [{ path, before, after }];
}

export function applyPatch<T>(value: T, patch: Patch): T {
  if (patch.path.length === 0) return patch.after as T;
  const [head, ...rest] = patch.path as [string, ...string[]];
  if (Array.isArray(value)) {
    const copy = [...value];
    const index = Number(head);
    copy[index] = applyPatch(copy[index], { ...patch, path: rest });
    return copy as T;
  }
  if (isPlainObject(value)) {
    const copy: Record<string, unknown> = { ...value };
    if (rest.length === 0) {
      if (patch.after === undefined) delete copy[head];
      else copy[head] = patch.after;
    } else {
      copy[head] = applyPatch(copy[head], { ...patch, path: rest });
    }
    return copy as T;
  }
  return value;
}

export function applyPatches<T>(value: T, patches: Patch[]): T {
  return patches.reduce((current, patch) => applyPatch(current, patch), value);
}

export function invertPatches(patches: Patch[]): Patch[] {
  return [...patches].reverse().map((p) => ({ path: p.path, before: p.after, after: p.before }));
}

export interface HistoryOptions {
  maxSnapshots?: number;
  maxPatchesPerTransaction?: number;
}

export class UndoHistory<T> {
  private past: Patch[][] = [];
  private future: Patch[][] = [];

  constructor(
    private currentValue: T,
    private options: HistoryOptions = {},
  ) {}

  get present(): T { return this.currentValue; }
  get canUndo(): boolean { return this.past.length > 0; }
  get canRedo(): boolean { return this.future.length > 0; }

  commit(next: T): Patch[] {
    const patches = diffObjects(this.currentValue, next);
    if (patches.length === 0) return patches;
    const cap = this.options.maxPatchesPerTransaction ?? 500;
    if (patches.length > cap) {
      // Fall back to a whole-value patch to bound memory.
      this.past.push([{ path: [], before: this.currentValue, after: next }]);
    } else {
      this.past.push(patches);
    }
    const max = this.options.maxSnapshots ?? 100;
    while (this.past.length > max) this.past.shift();
    this.future = [];
    this.currentValue = next;
    return patches;
  }

  transact(fn: (draft: T) => T) {
    return this.commit(fn(this.currentValue));
  }

  undo(): T {
    const patches = this.past.pop();
    if (!patches) return this.currentValue;
    this.currentValue = applyPatches(this.currentValue, invertPatches(patches));
    this.future.push(patches);
    return this.currentValue;
  }

  redo(): T {
    const patches = this.future.pop();
    if (!patches) return this.currentValue;
    this.currentValue = applyPatches(this.currentValue, patches);
    this.past.push(patches);
    return this.currentValue;
  }

  clear(next?: T) {
    if (next !== undefined) this.currentValue = next;
    this.past = [];
    this.future = [];
  }
}
