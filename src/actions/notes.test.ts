import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath }));

const prismaMock = vi.hoisted(() => ({
  note: {
    create: vi.fn(),
    findMany: vi.fn(),
    delete: vi.fn(),
  },
}));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { createNote, deleteNote, restoreNote } from "@/actions/notes";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import {
  BODY_MAX_LENGTH,
  NOTE_VALIDATION_MESSAGES,
  TITLE_MAX_LENGTH,
} from "@/lib/note-validation";

const createdAt = new Date("2026-12-31T10:00:00.000Z");

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "note_1",
    title: "Groceries",
    body: "Milk, eggs",
    createdAt,
    ...overrides,
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createNote", () => {
  it("saves the note and returns a snapshot with an ISO createdAt", async () => {
    prismaMock.note.create.mockResolvedValue(makeRow());

    const result = await createNote({ title: "Groceries", body: "Milk, eggs" });

    expect(prismaMock.note.create).toHaveBeenCalledWith({
      data: { title: "Groceries", body: "Milk, eggs" },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(result).toEqual({
      success: true,
      data: {
        id: "note_1",
        title: "Groceries",
        body: "Milk, eggs",
        createdAt: "2026-12-31T10:00:00.000Z",
      },
      error: null,
    });
  });

  it("persists trimmed title and body", async () => {
    prismaMock.note.create.mockResolvedValue(
      makeRow({ title: "Groceries", body: "Milk, eggs" }),
    );

    await createNote({ title: "  Groceries  ", body: "\n Milk, eggs \n" });

    expect(prismaMock.note.create).toHaveBeenCalledWith({
      data: { title: "Groceries", body: "Milk, eggs" },
    });
  });

  it("rejects a non-string payload without touching the database", async () => {
    const result = await createNote({ title: 1, body: "Milk" });

    expect(prismaMock.note.create).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.titleRequired,
    });
  });

  it("rejects an empty or whitespace-only title or body without touching the database", async () => {
    const emptyTitle = await createNote({ title: "   ", body: "Milk" });
    const emptyBody = await createNote({ title: "Groceries", body: "\n\t" });

    expect(prismaMock.note.create).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(emptyTitle).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.titleRequired,
    });
    expect(emptyBody).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.bodyRequired,
    });
  });

  it("rejects values over the length caps without touching the database", async () => {
    const overTitle = await createNote({
      title: "a".repeat(TITLE_MAX_LENGTH + 1),
      body: "Milk",
    });
    const overBody = await createNote({
      title: "Groceries",
      body: "b".repeat(BODY_MAX_LENGTH + 1),
    });

    expect(prismaMock.note.create).not.toHaveBeenCalled();
    expect(overTitle).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.titleTooLong,
    });
    expect(overBody).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.bodyTooLong,
    });
  });

  it("accepts values at the length caps", async () => {
    prismaMock.note.create.mockResolvedValue(
      makeRow({
        title: "a".repeat(TITLE_MAX_LENGTH),
        body: "b".repeat(BODY_MAX_LENGTH),
      }),
    );

    const result = await createNote({
      title: "a".repeat(TITLE_MAX_LENGTH),
      body: "b".repeat(BODY_MAX_LENGTH),
    });

    expect(result.success).toBe(true);
  });

  it("saves bodies with newlines and unicode", async () => {
    const body = "Line one\nLine two\n日本語 🎉";
    prismaMock.note.create.mockResolvedValue(
      makeRow({ title: "Café — メモ", body }),
    );

    const result = await createNote({
      title: "  Café — メモ  ",
      body: `\n ${body} \n`,
    });

    expect(prismaMock.note.create).toHaveBeenCalledWith({
      data: { title: "Café — メモ", body },
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.body).toBe(body);
    }
  });

  it("returns a friendly error when the database fails", async () => {
    prismaMock.note.create.mockRejectedValue(new Error("connection lost"));

    const result = await createNote({ title: "Groceries", body: "Milk" });

    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      data: null,
      error: NOTE_MESSAGES.generic,
    });
  });
});

describe("deleteNote", () => {
  it("deletes the row, revalidates, and returns the deleted row as a snapshot", async () => {
    prismaMock.note.delete.mockResolvedValue(makeRow());

    const result = await deleteNote("note_1");

    expect(prismaMock.note.delete).toHaveBeenCalledWith({
      where: { id: "note_1" },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(result).toEqual({
      success: true,
      data: {
        id: "note_1",
        title: "Groceries",
        body: "Milk, eggs",
        createdAt: "2026-12-31T10:00:00.000Z",
      },
      error: null,
    });
  });

  it("trims a valid id before deleting", async () => {
    prismaMock.note.delete.mockResolvedValue(makeRow());

    await deleteNote("  note_1  ");

    expect(prismaMock.note.delete).toHaveBeenCalledWith({
      where: { id: "note_1" },
    });
  });

  it("rejects an empty or whitespace-only id without touching the database", async () => {
    const empty = await deleteNote("");
    const whitespace = await deleteNote("   ");

    expect(prismaMock.note.delete).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
    expect(empty).toEqual({
      success: false,
      data: null,
      error: NOTE_MESSAGES.deleteInvalidId,
    });
    expect(whitespace).toEqual({
      success: false,
      data: null,
      error: NOTE_MESSAGES.deleteInvalidId,
    });
  });

  it("rejects missing or non-string ids without touching the database", async () => {
    const missing = await deleteNote(undefined as unknown as string);
    const number = await deleteNote(42 as unknown as string);
    const object = await deleteNote(
      { id: "note_1" } as unknown as string,
    );

    expect(prismaMock.note.delete).not.toHaveBeenCalled();
    for (const result of [missing, number, object]) {
      expect(result).toEqual({
        success: false,
        data: null,
        error: NOTE_MESSAGES.deleteInvalidId,
      });
    }
  });

  it("returns the generic error when the note does not exist or the database fails", async () => {
    prismaMock.note.delete.mockRejectedValue(new Error("Record not found"));

    const result = await deleteNote("missing_note");

    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      data: null,
      error: NOTE_MESSAGES.generic,
    });
    expect(console.error).toHaveBeenCalled();
  });
});

describe("restoreNote", () => {
  const snapshot = {
    id: "note_1",
    title: "Groceries",
    body: "Milk, eggs",
    createdAt: "2026-12-31T10:00:00.000Z",
  };

  it("re-creates the row with its original id, title, body and createdAt", async () => {
    prismaMock.note.create.mockResolvedValue(makeRow());

    const result = await restoreNote(snapshot);

    expect(prismaMock.note.create).toHaveBeenCalledWith({
      data: {
        id: "note_1",
        title: "Groceries",
        body: "Milk, eggs",
        createdAt,
      },
    });
    expect(revalidatePath).toHaveBeenCalledWith("/");
    expect(result).toEqual({ success: true, data: snapshot, error: null });
    if (result.success) {
      expect(result.data.id).toBe(snapshot.id);
      expect(result.data.createdAt).toBe(snapshot.createdAt);
    }
  });

  it("restores newlines and unicode byte-for-byte", async () => {
    const body = "Line one\nLine two\n日本語 🎉";
    const note = {
      id: "note_2",
      title: "Café — メモ",
      body,
      createdAt: "2026-12-31T10:00:00.000Z",
    };
    prismaMock.note.create.mockResolvedValue(
      makeRow({ ...note, createdAt }),
    );

    const result = await restoreNote(note);

    expect(prismaMock.note.create).toHaveBeenCalledWith({
      data: {
        id: note.id,
        title: note.title,
        body,
        createdAt,
      },
    });
    expect(result).toEqual({ success: true, data: note, error: null });
  });

  it("trims the title and body before storing them", async () => {
    prismaMock.note.create.mockResolvedValue(
      makeRow({ title: "Groceries", body: "Milk, eggs" }),
    );

    const result = await restoreNote({
      ...snapshot,
      title: "  Groceries  ",
      body: "\n Milk, eggs \n",
    });

    expect(prismaMock.note.create).toHaveBeenCalledWith({
      data: {
        id: "note_1",
        title: "Groceries",
        body: "Milk, eggs",
        createdAt,
      },
    });
    expect(result.success).toBe(true);
  });

  it("returns alreadyExists when the id already exists (double Undo, P2002)", async () => {
    prismaMock.note.create.mockRejectedValue(
      Object.assign(new Error("Unique constraint failed"), { code: "P2002" }),
    );

    const result = await restoreNote(snapshot);

    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      data: null,
      error: NOTE_MESSAGES.alreadyExists,
    });
    expect(console.error).not.toHaveBeenCalled();
  });

  it("returns the generic error and logs when the database fails", async () => {
    prismaMock.note.create.mockRejectedValue(new Error("connection lost"));

    const result = await restoreNote(snapshot);

    expect(revalidatePath).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      data: null,
      error: NOTE_MESSAGES.generic,
    });
    expect(console.error).toHaveBeenCalled();
  });

  it("rejects a missing or malformed snapshot without touching the database", async () => {
    const invalidInputs: unknown[] = [
      null,
      undefined,
      {},
      { ...snapshot, id: "" },
      { ...snapshot, title: "" },
      { ...snapshot, body: "" },
      { ...snapshot, createdAt: "yesterday" },
      { ...snapshot, createdAt: "2026-12-31" },
      { ...snapshot, createdAt: 1700000000000 },
    ];

    for (const input of invalidInputs) {
      const result = await restoreNote(input);
      expect(result).toEqual({
        success: false,
        data: null,
        error: NOTE_MESSAGES.restoreInvalidInput,
      });
    }

    expect(prismaMock.note.create).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("rejects a malformed snapshot whose id, title or body is not a string without touching the database", async () => {
    const invalidInputs: unknown[] = [
      { ...snapshot, id: 1 },
      { ...snapshot, title: 1 },
      { ...snapshot, body: 1 },
    ];

    for (const input of invalidInputs) {
      const result = await restoreNote(input);
      expect(result).toEqual({
        success: false,
        data: null,
        error: NOTE_MESSAGES.restoreInvalidInput,
      });
    }

    expect(prismaMock.note.create).not.toHaveBeenCalled();
  });

  it("rejects empty, whitespace-only or oversized title/body without touching the database", async () => {
    const whitespaceTitle = await restoreNote({
      ...snapshot,
      title: "   ",
    });
    const whitespaceBody = await restoreNote({ ...snapshot, body: "\n\t" });
    const overTitle = await restoreNote({
      ...snapshot,
      title: "a".repeat(TITLE_MAX_LENGTH + 1),
    });
    const overBody = await restoreNote({
      ...snapshot,
      body: "b".repeat(BODY_MAX_LENGTH + 1),
    });

    expect(prismaMock.note.create).not.toHaveBeenCalled();
    expect(whitespaceTitle).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.titleRequired,
    });
    expect(whitespaceBody).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.bodyRequired,
    });
    expect(overTitle).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.titleTooLong,
    });
    expect(overBody).toEqual({
      success: false,
      data: null,
      error: NOTE_VALIDATION_MESSAGES.bodyTooLong,
    });
  });
});
