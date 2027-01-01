import { describe, expect, it } from "vitest";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import {
  BODY_MAX_LENGTH,
  NOTE_VALIDATION_MESSAGES,
  TITLE_MAX_LENGTH,
} from "@/lib/note-validation";
import {
  noteSnapshotSchema,
  toNoteSnapshot,
  validateNoteSnapshot,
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

describe("validateNoteSnapshot", () => {
  const valid = {
    id: "note_1",
    title: "Groceries",
    body: "Milk, eggs",
    createdAt: "2026-12-31T10:00:00.000Z",
  };

  it("accepts a valid snapshot unchanged", () => {
    expect(validateNoteSnapshot(valid)).toEqual({ success: true, data: valid });
  });

  it("trims title and body while keeping id and createdAt", () => {
    expect(
      validateNoteSnapshot({
        ...valid,
        title: "  Groceries  ",
        body: "\n Milk, eggs \n",
      }),
    ).toEqual({
      success: true,
      data: { ...valid, title: "Groceries", body: "Milk, eggs" },
    });
  });

  it("rejects a malformed snapshot or non-ISO createdAt", () => {
    for (const input of [
      null,
      undefined,
      { ...valid, id: "" },
      { ...valid, createdAt: "yesterday" },
    ]) {
      expect(validateNoteSnapshot(input)).toEqual({
        success: false,
        error: NOTE_MESSAGES.restoreInvalidInput,
      });
    }
  });

  it("applies the note input limits to title and body", () => {
    expect(
      validateNoteSnapshot({ ...valid, title: "a".repeat(TITLE_MAX_LENGTH + 1) }),
    ).toEqual({ success: false, error: NOTE_VALIDATION_MESSAGES.titleTooLong });
    expect(
      validateNoteSnapshot({ ...valid, body: "b".repeat(BODY_MAX_LENGTH + 1) }),
    ).toEqual({ success: false, error: NOTE_VALIDATION_MESSAGES.bodyTooLong });
    expect(validateNoteSnapshot({ ...valid, title: "   " })).toEqual({
      success: false,
      error: NOTE_VALIDATION_MESSAGES.titleRequired,
    });
    expect(validateNoteSnapshot({ ...valid, body: "\t" })).toEqual({
      success: false,
      error: NOTE_VALIDATION_MESSAGES.bodyRequired,
    });
  });
});
