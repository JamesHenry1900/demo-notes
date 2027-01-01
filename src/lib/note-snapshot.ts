import { z } from "zod";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import { noteInputSchema } from "@/lib/note-validation";
import type { NoteSnapshot } from "@/types/note";

/** Shape a database row must have to be serialized into a `NoteSnapshot`. */
export interface NoteSnapshotSource {
  id: string;
  title: string;
  body: string;
  createdAt: Date;
}

/**
 * Validates a snapshot crossing the client boundary. Undo holds the deleted
 * note's snapshot in client state and re-validates it against this schema
 * before asking the server to re-create the note.
 */
export const noteSnapshotSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  body: z.string().min(1),
  createdAt: z.iso.datetime(),
});

/**
 * Serialize a row for the client: the `createdAt` date becomes an ISO string
 * and the fields are picked deliberately rather than spread.
 */
export function toNoteSnapshot(row: NoteSnapshotSource): NoteSnapshot {
  return {
    id: row.id,
    title: row.title,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
  };
}

export type NoteSnapshotValidationResult =
  | { success: true; data: NoteSnapshot }
  | { success: false; error: string };

/**
 * Validate a snapshot coming back from the client before it reaches Prisma:
 * the snapshot shape must hold (non-empty id/title/body, ISO `createdAt`) and
 * the note input rules still apply (trimmed, non-empty, 100 / 2,000 caps), so a
 * tampered snapshot is rejected without a database call.
 */
export function validateNoteSnapshot(
  input: unknown,
): NoteSnapshotValidationResult {
  const snapshot = noteSnapshotSchema.safeParse(input);
  if (!snapshot.success) {
    return { success: false, error: NOTE_MESSAGES.restoreInvalidInput };
  }

  const noteInput = noteInputSchema.safeParse({
    title: snapshot.data.title,
    body: snapshot.data.body,
  });
  if (!noteInput.success) {
    return {
      success: false,
      error: noteInput.error.issues[0]?.message ?? NOTE_MESSAGES.restoreInvalidInput,
    };
  }

  return {
    success: true,
    data: {
      id: snapshot.data.id,
      title: noteInput.data.title,
      body: noteInput.data.body,
      createdAt: snapshot.data.createdAt,
    },
  };
}
