import type { NoteSnapshot } from "@/types/note";

/** Shape a database row must have to be serialized into a `NoteSnapshot`. */
export interface NoteSnapshotSource {
  id: string;
  title: string;
  body: string;
  createdAt: Date;
}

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

/**
 * Newest first: `createdAt` descending, ties broken by `id` descending so the
 * order is deterministic when two notes share a timestamp.
 */
export function compareNotesNewestFirst(a: NoteSnapshot, b: NoteSnapshot): number {
  const byCreatedAt = Date.parse(b.createdAt) - Date.parse(a.createdAt);
  if (byCreatedAt !== 0) return byCreatedAt;
  if (a.id === b.id) return 0;
  return a.id < b.id ? 1 : -1;
}

/** Returns a new array ordered newest first; never mutates the input. */
export function sortNotesNewestFirst(notes: readonly NoteSnapshot[]): NoteSnapshot[] {
  return [...notes].sort(compareNotesNewestFirst);
}
