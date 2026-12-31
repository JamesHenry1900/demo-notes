"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { deleteNote, restoreNote } from "@/actions/notes";
import { NoteTimestamp } from "@/components/notes/NoteTimestamp";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import {
  isWithinUndoWindow,
  undoRemainingMs,
} from "@/lib/undo-window";
import type { NoteSnapshot } from "@/types/note";

interface NoteListProps {
  notes: NoteSnapshot[];
}

/** Read the wall clock through a module-level helper (keeps the component pure). */
function currentTimeMs(): number {
  return Date.now();
}

/** The most recent delete: its snapshot plus when the delete completed (epoch ms). */
interface UndoSlot {
  snapshot: NoteSnapshot;
  deletedAt: number;
}

/**
 * Newest-first note list. Deleting a note calls the `deleteNote` Server Action,
 * which revalidates `/` so the row disappears without a full page reload.
 * Each row tracks its own pending state so other notes stay usable while one
 * delete is in flight.
 *
 * After a successful delete the returned snapshot is held in client state for
 * the 5-second Undo window (one shared slot: deleting another note replaces
 * the snapshot and restarts the timer). The list itself stays mounted when the
 * last note goes, so the Undo control is not lost to the empty state.
 */
export function NoteList({ notes }: NoteListProps) {
  const [pendingIds, setPendingIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [error, setError] = useState<string | null>(null);
  const [undoSlot, setUndoSlot] = useState<UndoSlot | null>(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current !== null) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  /**
   * (Re)arm the expiry for `slot`: when the 5-second window closes, the Undo
   * control disappears and the held snapshot is discarded. Only the slot that
   * is still current is cleared, so a newer delete is never wiped out by an
   * older timer.
   */
  const armUndoExpiry = useCallback(
    (slot: UndoSlot) => {
      clearUndoTimer();
      const remaining = undoRemainingMs(slot.deletedAt, currentTimeMs());
      if (remaining <= 0) {
        setUndoSlot((current) => (current === slot ? null : current));
        return;
      }
      undoTimerRef.current = setTimeout(() => {
        undoTimerRef.current = null;
        setUndoSlot((current) => (current === slot ? null : current));
      }, remaining);
    },
    [clearUndoTimer],
  );

  // Clearing the timer on unmount keeps a closed window from setting state.
  useEffect(() => clearUndoTimer, [clearUndoTimer]);

  async function handleDelete(id: string) {
    setError(null);
    setPendingIds((current) => new Set(current).add(id));
    try {
      const result = await deleteNote(id);
      if (!result.success) {
        setError(result.error);
        return;
      }
      const slot: UndoSlot = {
        snapshot: result.data,
        deletedAt: currentTimeMs(),
      };
      setUndoSlot(slot);
      armUndoExpiry(slot);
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

  async function handleUndo() {
    const slot = undoSlot;
    if (slot === null || isRestoring) return;

    clearUndoTimer();
    if (!isWithinUndoWindow(slot.deletedAt, currentTimeMs())) {
      // The window closed between the last render and the click: no restore.
      setUndoSlot((current) => (current === slot ? null : current));
      return;
    }

    setError(null);
    setIsRestoring(true);
    try {
      const result = await restoreNote(slot.snapshot);
      if (result.success || result.error === NOTE_MESSAGES.alreadyExists) {
        // Restored, or the snapshot's id is already back (double Undo): both
        // clear the control without showing an error.
        setUndoSlot((current) => (current === slot ? null : current));
        return;
      }
      setError(result.error);
      armUndoExpiry(slot);
    } catch (caught) {
      console.error("restoreNote failed", caught);
      setError(NOTE_MESSAGES.generic);
      armUndoExpiry(slot);
    } finally {
      setIsRestoring(false);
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
      {undoSlot ? (
        <div className="flex items-center justify-between gap-3 rounded-md border border-zinc-200 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900">
          <p className="min-w-0 truncate text-zinc-700 dark:text-zinc-300">
            Deleted &ldquo;{undoSlot.snapshot.title}&rdquo;. Undo is available
            for 5 seconds.
          </p>
          <button
            type="button"
            onClick={() => void handleUndo()}
            disabled={isRestoring}
            className="inline-flex h-8 shrink-0 items-center justify-center rounded-md border border-zinc-200 bg-white px-3 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-300 dark:hover:bg-zinc-900"
          >
            {isRestoring ? "Restoring..." : "Undo"}
          </button>
        </div>
      ) : null}
      {notes.length === 0 ? (
        <EmptyState />
      ) : (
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
      )}
    </div>
  );
}

function EmptyState() {
  return (
    <section className="flex flex-col items-center gap-2 rounded-lg border border-dashed border-zinc-300 px-4 py-10 text-center dark:border-zinc-700">
      <h2 className="text-base font-semibold tracking-tight">No notes yet</h2>
      <p className="max-w-sm text-sm text-zinc-600 dark:text-zinc-400">
        Use the form above to save your first note.
      </p>
    </section>
  );
}
