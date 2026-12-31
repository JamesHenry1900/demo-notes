/**
 * How long Undo stays available after a delete completes (hard rules 5/6 in
 * `context/project-overview.md` §6). The window is client-side state on the
 * list component, so the duration and the expiry check live in this small pure
 * module that Vitest can cover (component tests are out of scope).
 */
export const UNDO_WINDOW_MS = 5000;

/**
 * Milliseconds left in the Undo window for a delete that completed at
 * `deletedAt` (epoch ms), measured against `now`. Returns 0 once the window has
 * closed — exactly `UNDO_WINDOW_MS` after the delete counts as expired.
 */
export function undoRemainingMs(deletedAt: number, now: number): number {
  const remaining = deletedAt + UNDO_WINDOW_MS - now;
  if (remaining <= 0) return 0;
  return Math.min(UNDO_WINDOW_MS, remaining);
}

/** True while the delete that completed at `deletedAt` can still be undone. */
export function isWithinUndoWindow(deletedAt: number, now: number): boolean {
  return undoRemainingMs(deletedAt, now) > 0;
}
