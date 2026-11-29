"use client";

import { useEffect, useRef } from "react";
import { gameRules } from "../rules/rules-copy";
import type { RulesViewProps } from "../types/endless";

export function RulesView({ onBack }: RulesViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <main className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto p-4">
      <section className="grid w-full max-w-lg gap-3 rounded-2xl bg-[var(--surface)] p-4" aria-labelledby="rules-heading">
        <h2 id="rules-heading" tabIndex={-1} ref={heading} className="m-0 text-xl font-bold">How to play</h2>
        <p className="m-0 text-sm">{gameRules.controls}</p>
        <p className="m-0 text-sm">{gameRules.objective}</p>
        <p className="m-0 text-sm">{gameRules.accessibility}</p>
        <button type="button" className="game-primary w-full" onClick={onBack}>Back to Settings</button>
      </section>
    </main>
  );
}
