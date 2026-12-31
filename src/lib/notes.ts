import type { NoteSnapshot } from "@/types/note";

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
