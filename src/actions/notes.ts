"use server";

import { revalidatePath } from "next/cache";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import { toNoteSnapshot } from "@/lib/note-snapshot";
import { validateNoteId, validateNoteInput } from "@/lib/note-validation";
import { prisma } from "@/lib/prisma";
import type { ActionResult, NoteSnapshot } from "@/types/note";

const HOME_PATH = "/";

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
