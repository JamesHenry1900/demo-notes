/**
 * Note shapes shared by the Server Actions and the components that call them.
 * Dates cross the server/client boundary as ISO strings.
 */
export interface NoteSnapshot {
  id: string;
  title: string;
  body: string;
  createdAt: string;
}

export type ActionResult<T> =
  | { success: true; data: T; error: null }
  | { success: false; data: null; error: string };
