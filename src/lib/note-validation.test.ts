import { describe, expect, it } from "vitest";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import {
  BODY_MAX_LENGTH,
  NOTE_VALIDATION_MESSAGES,
  TITLE_MAX_LENGTH,
  getNoteFieldErrors,
  noteInputSchema,
  validateNoteId,
  validateNoteInput,
} from "@/lib/note-validation";

describe("noteInputSchema", () => {
  it("trims title and body and accepts valid input", () => {
    const result = noteInputSchema.safeParse({
      title: "  Groceries  ",
      body: "\n Milk, eggs \n",
    });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual({
        title: "Groceries",
        body: "Milk, eggs",
      });
    }
  });

  it("rejects empty and whitespace-only fields after trimming", () => {
    const result = noteInputSchema.safeParse({
      title: "   \n ",
      body: "\t ",
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain(NOTE_VALIDATION_MESSAGES.titleRequired);
      expect(messages).toContain(NOTE_VALIDATION_MESSAGES.bodyRequired);
    }
  });

  it("accepts values exactly at the length caps", () => {
    const result = noteInputSchema.safeParse({
      title: "a".repeat(TITLE_MAX_LENGTH),
      body: "b".repeat(BODY_MAX_LENGTH),
    });

    expect(result.success).toBe(true);
  });

  it("rejects values one character over the length caps", () => {
    const result = noteInputSchema.safeParse({
      title: "a".repeat(TITLE_MAX_LENGTH + 1),
      body: "b".repeat(BODY_MAX_LENGTH + 1),
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain(NOTE_VALIDATION_MESSAGES.titleTooLong);
      expect(messages).toContain(NOTE_VALIDATION_MESSAGES.bodyTooLong);
    }
  });

  it("accepts unicode and newlines within the caps", () => {
    const result = noteInputSchema.safeParse({
      title: "Café 🎉 — メモ",
      body: "Line one\nLine two\n日本語",
    });

    expect(result.success).toBe(true);
  });

  it("rejects missing or non-string fields", () => {
    expect(
      noteInputSchema.safeParse({ title: "Groceries" }).success,
    ).toBe(false);
    expect(
      noteInputSchema.safeParse({ title: 1, body: "Milk" }).success,
    ).toBe(false);
    expect(noteInputSchema.safeParse(null).success).toBe(false);
  });
});

describe("validateNoteInput", () => {
  it("returns the trimmed data on success", () => {
    expect(
      validateNoteInput({ title: "  Groceries ", body: " Milk " }),
    ).toEqual({
      success: true,
      data: { title: "Groceries", body: "Milk" },
    });
  });

  it("returns the first validation message as a single error string", () => {
    expect(validateNoteInput({ title: " ", body: "Milk" })).toEqual({
      success: false,
      error: NOTE_VALIDATION_MESSAGES.titleRequired,
    });
  });

  it("returns a friendly message for non-object input", () => {
    const result = validateNoteInput(undefined);
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error).toBe(NOTE_VALIDATION_MESSAGES.invalidInput);
    }
  });
});

describe("getNoteFieldErrors", () => {
  it("returns an empty object for valid input", () => {
    expect(getNoteFieldErrors({ title: "Groceries", body: "Milk" })).toEqual({});
  });

  it("reports both fields when both are invalid", () => {
    expect(
      getNoteFieldErrors({
        title: "a".repeat(TITLE_MAX_LENGTH + 1),
        body: "",
      }),
    ).toEqual({
      title: NOTE_VALIDATION_MESSAGES.titleTooLong,
      body: NOTE_VALIDATION_MESSAGES.bodyRequired,
    });
  });

  it("reports only the invalid field when one is valid", () => {
    expect(getNoteFieldErrors({ title: "Groceries", body: "   " })).toEqual({
      body: NOTE_VALIDATION_MESSAGES.bodyRequired,
    });
  });
});

describe("validateNoteId", () => {
  it("returns the trimmed id for a valid string", () => {
    expect(validateNoteId("  note_1  ")).toEqual({
      success: true,
      data: "note_1",
    });
  });

  it("rejects empty, whitespace-only, missing, and non-string ids", () => {
    for (const input of ["", "   ", undefined, null, 42, { id: "note_1" }]) {
      expect(validateNoteId(input)).toEqual({
        success: false,
        error: NOTE_MESSAGES.deleteInvalidId,
      });
    }
  });
});
