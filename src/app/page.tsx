import { Suspense } from "react";
import { connection } from "next/server";
import { NoteForm } from "@/components/notes/NoteForm";
import { NoteList } from "@/components/notes/NoteList";
import { toNoteSnapshot } from "@/lib/note-snapshot";
import { sortNotesNewestFirst } from "@/lib/notes";

export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 py-10">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Demo Notes</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Save a title and body — newest first.
        </p>
      </header>

      <NoteForm />

      <Suspense fallback={<NoteListFallback />}>
        <NoteListSection />
      </Suspense>
    </main>
  );
}

/**
 * The list reads from Postgres at request time. `connection()` marks this hole
 * dynamic, so `npm run build` never awaits the query or needs `DATABASE_URL`
 * (ADR 0001) while the page still renders fresh rows on every request.
 * `@/lib/prisma` is imported lazily for the same reason: it throws at module
 * evaluation when `DATABASE_URL` is missing, which would break the build.
 */
async function NoteListSection() {
  await connection();
  const { prisma } = await import("@/lib/prisma");
  const rows = await prisma.note.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });

  // The list stays mounted even with zero notes: it owns the 5-second Undo
  // state, so deleting the last note must not unmount it into an empty state.
  return <NoteList notes={sortNotesNewestFirst(rows.map(toNoteSnapshot))} />;
}

function NoteListFallback() {
  return (
    <div className="flex flex-col gap-2" aria-busy="true">
      <span className="sr-only">Loading notes</span>
      <div className="h-16 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
      <div className="h-16 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
      <div className="h-16 w-full animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-900" />
    </div>
  );
}
