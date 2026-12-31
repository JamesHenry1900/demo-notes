import { describe, expect, it } from "vitest";
import { sortNotesNewestFirst } from "@/lib/notes";
import type { NoteSnapshot } from "@/types/note";

function note(id: string, createdAt: string): NoteSnapshot {
  return { id, title: id, body: id, createdAt };
}

describe("sortNotesNewestFirst", () => {
  it("orders by createdAt descending", () => {
    const result = sortNotesNewestFirst([
      note("a", "2026-12-31T09:00:00.000Z"),
      note("c", "2026-12-31T11:00:00.000Z"),
      note("b", "2026-12-31T10:00:00.000Z"),
    ]);

    expect(result.map((n) => n.id)).toEqual(["c", "b", "a"]);
  });

  it("breaks createdAt ties by id descending", () => {
    const same = "2026-12-31T10:00:00.000Z";
    const result = sortNotesNewestFirst([
      note("aaa", same),
      note("ccc", same),
      note("bbb", same),
    ]);

    expect(result.map((n) => n.id)).toEqual(["ccc", "bbb", "aaa"]);
  });

  it("does not mutate the input array", () => {
    const input = [
      note("old", "2026-12-31T09:00:00.000Z"),
      note("new", "2026-12-31T11:00:00.000Z"),
    ];

    sortNotesNewestFirst(input);

    expect(input.map((n) => n.id)).toEqual(["old", "new"]);
  });
});
