export type LeaderboardCategory = "standard" | "simplified";

export interface ScoreRecord {
  name: string;
  score: number;
}

export interface Leaderboard {
  version: 1;
  records: ScoreRecord[];
}

export interface ScoreSubmission {
  score: number;
  submitted: boolean;
  category: LeaderboardCategory;
}

export interface LeaderboardTableProps {
  records: ScoreRecord[];
}

export interface ScoreEntryProps {
  onSubmit: (name: string) => boolean;
  disabled?: boolean;
}