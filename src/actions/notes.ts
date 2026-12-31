"use server";

import { revalidatePath } from "next/cache";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import { toNoteSnapshot } from "@/lib/notes";
import { prisma } from "@/lib/prisma";
import type { ActionResult, NoteSnapshot } from "@/types/note";

const HOME_PATH = "/";

interface NoteInput {
  title: string;
  body: string;
}

function isNoteInput(input: unknown): input is NoteInput {
  if (typeof input !== "object" || input === null) return false;
  const candidate = input as { title?: unknown; body?: unknown };
  return typeof candidate.title === "string" && typeof candidate.body === "string";
}

/**
 * Save a note. Input validation (empty fields, length caps) lands in the next
 * milestone; for now this only guards the shape and persists what the form sent.
 */
export async function createNote(
  input: unknown,
): Promise<ActionResult<NoteSnapshot>> {
  if (!isNoteInput(input)) {
    return { success: false, data: null, error: NOTE_MESSAGES.invalidInput };
  }

  try {
    const note = await prisma.note.create({
      data: { title: input.title, body: input.body },
    });
    revalidatePath(HOME_PATH);
    return { success: true, data: toNoteSnapshot(note), error: null };
  } catch (error) {
    console.error("createNote failed", error);
    return { success: false, data: null, error: NOTE_MESSAGES.generic };
  }
}
