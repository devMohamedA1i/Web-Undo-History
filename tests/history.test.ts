import { describe, expect, it } from "vitest";
import { UndoHistory, applyPatches, diffObjects, invertPatches } from "../src/history";

describe("diffObjects", () => {
  it("produces leaf patches and round-trips", () => {
    const before = { user: { name: "Ada", tags: ["a"] }, count: 1 };
    const after = { user: { name: "Lin", tags: ["a"] }, count: 2 };
    const patches = diffObjects(before, after);
    expect(applyPatches(before, patches)).toEqual(after);
    expect(applyPatches(after, invertPatches(patches))).toEqual(before);
  });
});

describe("UndoHistory", () => {
  it("undoes transactions as one step", () => {
    const history = new UndoHistory({ a: 1, b: 1 });
    history.transact((draft) => ({ ...draft, a: 2, b: 2 }));
    expect(history.present).toEqual({ a: 2, b: 2 });
    expect(history.undo()).toEqual({ a: 1, b: 1 });
    expect(history.redo()).toEqual({ a: 2, b: 2 });
  });

  it("caps snapshot history", () => {
    const history = new UndoHistory(0, { maxSnapshots: 2 });
    history.commit(1); history.commit(2); history.commit(3);
    expect(history.undo()).toBe(2);
    expect(history.undo()).toBe(1);
    expect(history.canUndo).toBe(false);
  });
});
