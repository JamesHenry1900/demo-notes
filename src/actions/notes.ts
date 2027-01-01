"use server";

import { revalidatePath } from "next/cache";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import { toNoteSnapshot, validateNoteSnapshot } from "@/lib/note-snapshot";
import { validateNoteId, validateNoteInput } from "@/lib/note-validation";
import { prisma } from "@/lib/prisma";
import type { ActionResult, NoteSnapshot } from "@/types/note";

const HOME_PATH = "/";
const UNIQUE_CONSTRAINT_ERROR = "P2002";

/** Prisma surfaces a duplicate primary key as a known request error with code P2002. */
function isUniqueConstraintError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === UNIQUE_CONSTRAINT_ERROR
  );
}

/**
 * Save a note. Input is validated (trimmed, non-empty, capped at 100/2,000
 * characters) before Prisma is touched; invalid input never hits the database.
 */
export async function createNote(
  input: unknown,
): Promise<ActionResult<NoteSnapshot>> {
  const validation = validateNoteInput(input);
  if (!validation.success) {
    return { success: false, data: null, error: validation.error };
  }

  try {
    const note = await prisma.note.create({
      data: { title: validation.data.title, body: validation.data.body },
    });
    revalidatePath(HOME_PATH);
    return { success: true, data: toNoteSnapshot(note), error: null };
  } catch (error) {
    console.error("createNote failed", error);
    return { success: false, data: null, error: NOTE_MESSAGES.generic };
  }
}

/**
 * Delete a note immediately (hard delete). The id is validated before Prisma
 * is touched; on success the deleted row comes back as a snapshot so the Undo
 * flow can re-create it with its original title, body and `createdAt`.
 */
export async function deleteNote(
  id: string,
): Promise<ActionResult<NoteSnapshot>> {
  const validation = validateNoteId(id);
  if (!validation.success) {
    return { success: false, data: null, error: validation.error };
  }

  try {
    const note = await prisma.note.delete({
      where: { id: validation.data },
    });
    revalidatePath(HOME_PATH);
    return { success: true, data: toNoteSnapshot(note), error: null };
  } catch (error) {
    console.error("deleteNote failed", error);
    return { success: false, data: null, error: NOTE_MESSAGES.generic };
  }
}

/**
 * Undo a delete: re-create the note from the snapshot the client held for the
 * 5-second window, with its original `id`, title, body and `createdAt` so it
 * returns to its old place in the newest-first list. The snapshot is validated
 * against the note input rules before Prisma is touched; a duplicate `id`
 * (Prisma P2002, e.g. a double Undo) is a silent no-op reported as the
 * `alreadyExists` sentinel rather than an error.
 */
export async function restoreNote(
  snapshot: unknown,
): Promise<ActionResult<NoteSnapshot>> {
  const validation = validateNoteSnapshot(snapshot);
  if (!validation.success) {
    return { success: false, data: null, error: validation.error };
  }

  const { id, title, body, createdAt } = validation.data;

  try {
    const note = await prisma.note.create({
      data: { id, title, body, createdAt: new Date(createdAt) },
    });
    revalidatePath(HOME_PATH);
    return { success: true, data: toNoteSnapshot(note), error: null };
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return { success: false, data: null, error: NOTE_MESSAGES.alreadyExists };
    }
    console.error("restoreNote failed", error);
    return { success: false, data: null, error: NOTE_MESSAGES.generic };
  }
}
