import type { NoteSnapshot } from "@/types/note";
import { NoteTimestamp } from "@/components/notes/NoteTimestamp";

interface NoteListProps {
  notes: NoteSnapshot[];
}

export function NoteList({ notes }: NoteListProps) {
  return (
    <ul className="flex flex-col gap-2">
      {notes.map((note) => (
        <li
          key={note.id}
          className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-950"
        >
          <h3 className="truncate text-sm font-medium">{note.title}</h3>
          <p className="mt-1 whitespace-pre-wrap break-words text-sm text-zinc-600 dark:text-zinc-400">
            {note.body}
          </p>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-500">
            <NoteTimestamp iso={note.createdAt} />
          </p>
        </li>
      ))}
    </ul>
  );
}
