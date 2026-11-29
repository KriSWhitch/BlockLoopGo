"use client";

import type { LeaderboardTableProps } from "../types/records";

export function LeaderboardTable({ records }: LeaderboardTableProps) {
  return (
    <table className="w-full border-collapse text-left">
      <caption className="p-2 text-left font-bold">Local top ten</caption>
      <thead><tr><th className="border border-[var(--muted)] p-2" scope="col">Rank</th><th className="border border-[var(--muted)] p-2" scope="col">Name</th><th className="border border-[var(--muted)] p-2" scope="col">Score</th></tr></thead>
      <tbody>
        {records.length === 0
          ? <tr><td colSpan={3}>No records yet</td></tr>
          : records.map((record, index) => (
            <tr key={`${record.name}-${record.score}-${index}`}>
              <td className="border border-[var(--muted)] p-2">{index + 1}</td><td className="border border-[var(--muted)] p-2">{record.name}</td><td className="border border-[var(--muted)] p-2">{record.score}</td>
            </tr>
          ))}
      </tbody>
    </table>
  );
}
