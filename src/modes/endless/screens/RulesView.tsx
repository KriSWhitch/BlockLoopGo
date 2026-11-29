"use client";

import { useEffect, useRef } from "react";
import { obstacleRules } from "../rules/rules-copy";
import type { RulesViewProps } from "../types/endless";

export function RulesView({ onBack }: RulesViewProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <main className="min-h-0 flex-1 overflow-y-auto p-4">
      <section className="mx-auto max-w-lg rounded-2xl bg-[var(--surface)] p-4" aria-labelledby="rules-heading">
        <h2 id="rules-heading" tabIndex={-1} ref={heading}>Rules</h2>
        <p>Press Space or the Jump control. Release sooner for a lower jump. To stay on the track, give no input.</p>
        <p>Warnings name the obstacles ahead. A timing marker tells you the jump window has opened. For a combined warning, use the building&apos;s jump to pass both.</p>
        <p>Standard is faster and can combine obstacles. Simplified gives longer warnings and jump windows, with one obstacle at a time.</p>
        <h3>Obstacle responses</h3>
        <dl>{obstacleRules.map(({ name, response }) => <div key={name}>
          <dt className="font-bold">{name}</dt><dd className="mb-2 ml-0">{response}</dd>
        </div>)}</dl>
        <button type="button" className="game-primary w-full" onClick={onBack}>Back to Settings</button>
      </section>
    </main>
  );
}
