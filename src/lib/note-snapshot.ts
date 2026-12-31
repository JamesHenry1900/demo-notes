import { z } from "zod";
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
