import { describe, expect, it } from "vitest";
import {
  noteSnapshotSchema,
  toNoteSnapshot,
} from "@/lib/note-snapshot";

const createdAt = new Date("2026-12-31T10:00:00.000Z");

describe("toNoteSnapshot", () => {
  it("serializes the row with an ISO createdAt and only the snapshot fields", () => {
    const snapshot = toNoteSnapshot({
      id: "note_1",
      title: "Groceries",
      body: "Milk, eggs",
      createdAt,
      extra: "ignored",
    } as never);

    expect(snapshot).toEqual({
      id: "note_1",
      title: "Groceries",
      body: "Milk, eggs",
      createdAt: "2026-12-31T10:00:00.000Z",
    });
  });

  it("produces a snapshot that passes the schema", () => {
    const snapshot = toNoteSnapshot({
      id: "note_1",
      title: "Groceries",
      body: "Milk, eggs",
      createdAt,
    });

    expect(noteSnapshotSchema.parse(snapshot)).toEqual(snapshot);
  });
});

describe("noteSnapshotSchema", () => {
  const valid = {
    id: "note_1",
    title: "Groceries",
    body: "Milk, eggs",
    createdAt: "2026-12-31T10:00:00.000Z",
  };

  it("accepts a valid snapshot", () => {
    expect(noteSnapshotSchema.parse(valid)).toEqual(valid);
  });

  it("rejects missing fields", () => {
    for (const field of ["id", "title", "body", "createdAt"] as const) {
      const rest: Record<string, string> = { ...valid };
      delete rest[field];
      expect(noteSnapshotSchema.safeParse(rest).success).toBe(false);
    }
    expect(noteSnapshotSchema.safeParse(null).success).toBe(false);
  });

  it("rejects empty id, title, or body", () => {
    expect(noteSnapshotSchema.safeParse({ ...valid, id: "" }).success).toBe(false);
    expect(noteSnapshotSchema.safeParse({ ...valid, title: "" }).success).toBe(false);
    expect(noteSnapshotSchema.safeParse({ ...valid, body: "" }).success).toBe(false);
  });

  it("rejects a createdAt that is not an ISO datetime string", () => {
    expect(
      noteSnapshotSchema.safeParse({ ...valid, createdAt: "yesterday" }).success,
    ).toBe(false);
    expect(
      noteSnapshotSchema.safeParse({ ...valid, createdAt: 1700000000000 }).success,
    ).toBe(false);
    expect(
      noteSnapshotSchema.safeParse({ ...valid, createdAt: "2026-12-31" }).success,
    ).toBe(false);
  });
});
