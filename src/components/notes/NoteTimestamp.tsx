"use client";

import { useSyncExternalStore } from "react";

interface NoteTimestampProps {
  iso: string;
}

const subscribe = () => () => {};

function formatIn(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    ...(timeZone ? { timeZone } : {}),
  }).format(new Date(iso));
}

/**
 * Renders the note's creation time in the viewer's local time zone.
 *
 * The server cannot know the viewer's zone, so it renders UTC. `useSyncExternalStore`
 * renders that same UTC snapshot while hydrating (no hydration mismatch), then
 * switches to the viewer's local time on the client.
 */
export function NoteTimestamp({ iso }: NoteTimestampProps) {
  const label = useSyncExternalStore(
    subscribe,
    () => formatIn(iso),
    () => formatIn(iso, "UTC"),
  );

  return <time dateTime={iso}>{label}</time>;
}
