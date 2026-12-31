/**
 * User-facing note messages shared between the note Server Actions and the
 * components that call them (a `"use server"` file can only export functions).
 */
export const NOTE_MESSAGES = {
  invalidInput: "Could not save this note",
  deleteInvalidId: "Could not delete this note",
  generic: "Something went wrong. Please try again.",
} as const;
