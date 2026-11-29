"use client";

import { type FormEvent, useState } from "react";
import type { ScoreEntryProps } from "../types/records";

export function ScoreEntry({ onSubmit, disabled = false }: ScoreEntryProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const accepted = onSubmit(name);
    setError(accepted ? "" : "Enter a name to save this score.");
    if (accepted) setName("");
  }

  return (
    <form className="grid gap-2.5" onSubmit={submit}>
      <label htmlFor="player-name">Your name</label>
      <input className="min-h-11 border border-[var(--muted)] bg-[var(--surface)] px-3 text-[var(--ink)]" id="player-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={40} required disabled={disabled} />
      {error && <p role="alert" className="m-0">{error}</p>}
      <button className="min-h-11 rounded-md bg-[var(--accent)] px-6 py-3 font-semibold text-white disabled:opacity-50" type="submit" disabled={disabled}>Save score</button>
    </form>
  );
}
