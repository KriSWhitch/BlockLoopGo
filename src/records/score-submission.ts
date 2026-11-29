import { insertRecord, qualifies } from "./leaderboard";
import type { Leaderboard, LeaderboardCategory, ScoreSubmission } from "./types/records";

export function createScoreSubmission(score: number, category: LeaderboardCategory = "standard"): ScoreSubmission {
  return { score, submitted: false, category };
}

export function submitScore(submission: ScoreSubmission, name: string, board: Leaderboard): { submission: ScoreSubmission; board: Leaderboard; rank: number | null } {
  if (submission.submitted || !qualifies(submission.score, board) || !name.trim()) {
    return { submission, board, rank: null };
  }
  const rank = board.records.filter((record) => record.score >= submission.score).length + 1;
  const nextBoard = insertRecord(name, submission.score, board);
  return { submission: { ...submission, submitted: true }, board: nextBoard, rank };
}
