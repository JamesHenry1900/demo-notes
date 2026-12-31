"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { createNote } from "@/actions/notes";
import { NOTE_MESSAGES } from "@/lib/note-messages";
import {
  BODY_MAX_LENGTH,
  TITLE_MAX_LENGTH,
  getNoteFieldErrors,
  type NoteFieldErrors,
} from "@/lib/note-validation";

/**
 * Save form for notes. The `createNote` Server Action persists the note and
 * calls `revalidatePath("/")`, which refreshes the list on success.
 * Input is checked client-side first (same schema as the action); invalid
 * input never reaches the Server Action, and the entered text is kept on errors.
 */
export function NoteForm() {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<NoteFieldErrors>({});
  const [isPending, startTransition] = useTransition();
  const idPrefix = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const nextFieldErrors = getNoteFieldErrors({ title, body });
    setFieldErrors(nextFieldErrors);
    if (Object.keys(nextFieldErrors).length > 0) return;

    startTransition(async () => {
      try {
        const result = await createNote({ title, body });
        if (!result.success) {
          setError(result.error ?? NOTE_MESSAGES.generic);
          return;
        }
        setTitle("");
        setBody("");
        setFieldErrors({});
      } catch (caught) {
        console.error("createNote failed", caught);
        setError(NOTE_MESSAGES.generic);
      }
    });
  }

  const titleError = fieldErrors.title;
  const bodyError = fieldErrors.body;

  return (
    <section
      aria-labelledby="new-note-heading"
      className="rounded-lg border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950"
    >
      <h2 id="new-note-heading" className="mb-3 text-sm font-medium">
        New note
      </h2>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3" noValidate>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-title`} className="text-sm font-medium">
            Title
          </label>
          <input
            id={`${idPrefix}-title`}
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Groceries"
            maxLength={TITLE_MAX_LENGTH}
            required
            disabled={isPending}
            aria-invalid={titleError || error ? true : undefined}
            aria-describedby={titleError ? `${idPrefix}-title-error` : undefined}
            className="h-9 w-full rounded-md border border-zinc-200 bg-transparent px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:opacity-50 dark:border-zinc-800"
          />
          {titleError ? (
            <p
              id={`${idPrefix}-title-error`}
              role="alert"
              className="text-sm text-red-700 dark:text-red-300"
            >
              {titleError}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${idPrefix}-body`} className="text-sm font-medium">
            Body
          </label>
          <textarea
            id={`${idPrefix}-body`}
            name="body"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Milk, eggs, bread"
            rows={4}
            maxLength={BODY_MAX_LENGTH}
            required
            disabled={isPending}
            aria-invalid={bodyError || error ? true : undefined}
            aria-describedby={bodyError ? `${idPrefix}-body-error` : undefined}
            className="w-full resize-y rounded-md border border-zinc-200 bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-zinc-400 disabled:opacity-50 dark:border-zinc-800"
          />
          {bodyError ? (
            <p
              id={`${idPrefix}-body-error`}
              role="alert"
              className="text-sm text-red-700 dark:text-red-300"
            >
              {bodyError}
            </p>
          ) : null}
        </div>

        {error ? (
          <p
            role="alert"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300"
          >
            {error}
          </p>
        ) : null}

        <div className="flex items-center gap-2">
          <button
            type="submit"
            disabled={isPending}
            className="inline-flex h-9 items-center justify-center rounded-md bg-zinc-900 px-4 text-sm font-medium text-white transition-colors hover:bg-zinc-700 disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-300"
          >
            {isPending ? "Saving..." : "Save note"}
          </button>
        </div>
      </form>
    </section>
  );
}
