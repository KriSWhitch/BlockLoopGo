import type { Leaderboard, LeaderboardCategory, ScoreRecord } from "./types/records";

export const LEADERBOARD_KEY = "block-loop-go:leaderboard";
export const EMPTY_LEADERBOARD: Leaderboard = { version: 1, records: [] };

export function leaderboardKey(category: LeaderboardCategory): string {
  return category === "simplified" ? `${LEADERBOARD_KEY}:simplified` : LEADERBOARD_KEY;
}

export function normalizeName(value: string): string {
  return value.trim();
}

export function qualifies(score: number, board: Leaderboard): boolean {
  if (!Number.isSafeInteger(score) || score < 0) return false;
  return board.records.length < 10 || score > board.records[9].score;
}

export function insertRecord(name: string, score: number, board: Leaderboard): Leaderboard {
  const normalizedName = normalizeName(name);
  if (!normalizedName || !qualifies(score, board)) return board;
  const records = [...board.records, { name: normalizedName, score }]
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  return { version: 1, records };
}

export function decodeLeaderboard(raw: string | null): Leaderboard {
  if (!raw) return EMPTY_LEADERBOARD;
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object" || !("version" in value) || !("records" in value)) return EMPTY_LEADERBOARD;
    const payload = value as { version?: unknown; records?: unknown };
    if (payload.version !== 1 || !Array.isArray(payload.records)) return EMPTY_LEADERBOARD;
    const records = payload.records.flatMap((entry): ScoreRecord[] => {
      if (!entry || typeof entry !== "object") return [];
      const item = entry as { name?: unknown; score?: unknown };
      if (typeof item.name !== "string" || !item.name.trim() || !Number.isSafeInteger(item.score) || (item.score as number) < 0) return [];
      return [{ name: item.name.trim(), score: item.score as number }];
    }).sort((a, b) => b.score - a.score).slice(0, 10);
    return { version: 1, records };
  } catch {
    return EMPTY_LEADERBOARD;
  }
}
