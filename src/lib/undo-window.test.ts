import { describe, expect, it } from "vitest";
import {
  UNDO_WINDOW_MS,
  isWithinUndoWindow,
  undoRemainingMs,
} from "@/lib/undo-window";

const deletedAt = 1_800_000_000_000;

describe("UNDO_WINDOW_MS", () => {
  it("is 5 seconds", () => {
    expect(UNDO_WINDOW_MS).toBe(5000);
  });
});

describe("isWithinUndoWindow", () => {
  it("accepts a click right after the delete completes", () => {
    expect(isWithinUndoWindow(deletedAt, deletedAt)).toBe(true);
  });

  it("accepts 4,999 ms after the delete", () => {
    expect(isWithinUndoWindow(deletedAt, deletedAt + 4999)).toBe(true);
  });

  it("treats exactly 5,000 ms as expired", () => {
    expect(isWithinUndoWindow(deletedAt, deletedAt + 5000)).toBe(false);
  });

  it("rejects anything after the window", () => {
    expect(isWithinUndoWindow(deletedAt, deletedAt + 5001)).toBe(false);
    expect(isWithinUndoWindow(deletedAt, deletedAt + 60_000)).toBe(false);
  });
});

describe("undoRemainingMs", () => {
  it("counts down to zero across the window", () => {
    expect(undoRemainingMs(deletedAt, deletedAt)).toBe(UNDO_WINDOW_MS);
    expect(undoRemainingMs(deletedAt, deletedAt + 1)).toBe(UNDO_WINDOW_MS - 1);
    expect(undoRemainingMs(deletedAt, deletedAt + 4999)).toBe(1);
  });

  it("returns 0 once the window is closed", () => {
    expect(undoRemainingMs(deletedAt, deletedAt + 5000)).toBe(0);
    expect(undoRemainingMs(deletedAt, deletedAt + 60_000)).toBe(0);
  });

  it("never exceeds the full window if the clock reports an earlier time", () => {
    expect(undoRemainingMs(deletedAt, deletedAt - 1000)).toBe(UNDO_WINDOW_MS);
  });
});
