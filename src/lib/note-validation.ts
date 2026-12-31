import { z } from "zod";
import { NOTE_MESSAGES } from "@/lib/note-messages";

export const TITLE_MAX_LENGTH = 100;
export const BODY_MAX_LENGTH = 2000;

/** User-facing validation messages shared by the form and the Server Action. */
export const NOTE_VALIDATION_MESSAGES = {
  titleRequired: "Title is required.",
  titleTooLong: `Title must be ${TITLE_MAX_LENGTH} characters or fewer.`,
  bodyRequired: "Body is required.",
  bodyTooLong: `Body must be ${BODY_MAX_LENGTH} characters or fewer.`,
  invalidInput: NOTE_MESSAGES.invalidInput,
} as const;

/**
 * Trims both fields before measuring, so whitespace-only input is rejected as
 * empty and the length caps apply to the trimmed value that gets stored.
 */
export const noteInputSchema = z.object(
  {
    title: z
      .string({ error: NOTE_VALIDATION_MESSAGES.titleRequired })
      .trim()
      .min(1, NOTE_VALIDATION_MESSAGES.titleRequired)
      .max(TITLE_MAX_LENGTH, NOTE_VALIDATION_MESSAGES.titleTooLong),
    body: z
      .string({ error: NOTE_VALIDATION_MESSAGES.bodyRequired })
      .trim()
      .min(1, NOTE_VALIDATION_MESSAGES.bodyRequired)
      .max(BODY_MAX_LENGTH, NOTE_VALIDATION_MESSAGES.bodyTooLong),
  },
  { error: NOTE_VALIDATION_MESSAGES.invalidInput },
);

export type NoteInput = z.infer<typeof noteInputSchema>;

export type NoteValidationResult =
  | { success: true; data: NoteInput }
  | { success: false; error: string };

export type NoteIdValidationResult =
  | { success: true; data: string }
  | { success: false; error: string };

/**
 * Validate a note id before it reaches Prisma. Accepts unknown input so a
 * malformed payload from the client is rejected without a database call.
 */
export const noteIdSchema = z
  .string({ error: NOTE_MESSAGES.deleteInvalidId })
  .trim()
  .min(1, NOTE_MESSAGES.deleteInvalidId);

export function validateNoteId(input: unknown): NoteIdValidationResult {
  const parsed = noteIdSchema.safeParse(input);
  if (parsed.success) return { success: true, data: parsed.data };
  return {
    success: false,
    error: parsed.error.issues[0]?.message ?? NOTE_MESSAGES.deleteInvalidId,
  };
}

export interface NoteFieldErrors {
  title?: string;
  body?: string;
}

/**
 * Validate arbitrary input for the Server Action. Returns the first issue's
 * message on failure so `{ success, data, error }` stays a single string.
 */
export function validateNoteInput(input: unknown): NoteValidationResult {
  const parsed = noteInputSchema.safeParse(input);
  if (parsed.success) return { success: true, data: parsed.data };
  return {
    success: false,
    error:
      parsed.error.issues[0]?.message ?? NOTE_VALIDATION_MESSAGES.invalidInput,
  };
}

/** Per-field messages for the form; empty object means the input is valid. */
export function getNoteFieldErrors(input: unknown): NoteFieldErrors {
  const parsed = noteInputSchema.safeParse(input);
  if (parsed.success) return {};

  const errors: NoteFieldErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (field === "title" && errors.title === undefined) {
      errors.title = issue.message;
    } else if (field === "body" && errors.body === undefined) {
      errors.body = issue.message;
    }
  }
  return errors;
}
