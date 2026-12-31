/**
 * User-facing note messages shared between the note Server Actions and the
 * components that call them (a `"use server"` file can only export functions).
 */
export const NOTE_MESSAGES = {
  invalidInput: "Could not save this note",
  deleteInvalidId: "Could not delete this note",
  restoreInvalidInput: "Could not restore this note",
  /**
   * Sentinel returned when the snapshot's `id` already exists again (Prisma
   * P2002, e.g. a double Undo). The client compares against it and treats it
   * as a silent no-op rather than an error.
   */
  alreadyExists: "alreadyExists",
  generic: "Something went wrong. Please try again.",
} as const;
