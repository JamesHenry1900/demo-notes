"use client";

import { useState } from "react";
import { deleteNote } from "@/actions/notes";
import { NoteTimestamp } from "@/components/notes/NoteTimestamp";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import type { NoteSnapshot } from "@/types/note";

interface NoteListProps {
  notes: NoteSnapshot[];
}

/**
 * Newest-first note list. Deleting a note calls the `deleteNote` Server Action,
 * which revalidates `/` so the row disappears without a full page reload.
 * Each row tracks its own pending state so other notes stay usable while one
 * delete is in flight.
 */
export function NoteList({ notes }: NoteListProps) {
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [error, setError] = useState<string | null>(null);

  async function handleDelete(id: string) {
    setError(null);
    setPendingIds((current) => new Set(current).add(id));
    try {
      const result = await deleteNote(id);
      if (!result.success) setError(result.error);
    } catch (caught) {
      console.error("deleteNote failed", caught);
      setError(NOTE_MESSAGES.generic);
    } finally {
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {error ? (
        <p
          role="alert"
          className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
        >
          {error}
        </p>
      ) : null}
      <ul className="flex flex-col gap-2">
        {notes.map((note) => {
          const isPending = pendingIds.has(note.id);

          return (
            <li
              key={note.id}
              className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="truncate text-sm font-medium">{note.title}</h3>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-600 dark:text-zinc-400">
                    {note.body}
                  </p>
                  <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-500">
                    <NoteTimestamp iso={note.createdAt} />
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleDelete(note.id)}
                  disabled={isPending}
                  aria-label={`Delete note: ${note.title}`}
                  className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900"
                >
                  {isPending ? "Deleting..." : "Delete"}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
