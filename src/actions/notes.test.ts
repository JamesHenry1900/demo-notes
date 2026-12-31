import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { revalidatePath } = vi.hoisted(() => ({ revalidatePath: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath }));

const prismaMock = vi.hoisted(() => ({
  note: {
    create: vi.fn(),
    findMany: vi.fn(),
  },
}));
vi.mock("@/lib/prisma", () => ({ prisma: prismaMock }));

import { createNote } from "@/actions/notes";
import { NOTE_MESSAGES } from "@/lib/note-messages";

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

  it("rejects a non-string payload without touching the database", async () => {
    const result = await createNote({ title: 1, body: "Milk" });

    expect(prismaMock.note.create).not.toHaveBeenCalled();
    expect(result).toEqual({
      success: false,
      data: null,
      error: NOTE_MESSAGES.invalidInput,
    });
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
