import { describe, expect, it } from "vitest";
import { decodeLeaderboard, EMPTY_LEADERBOARD, insertRecord, qualifies } from "@/records/leaderboard";
import { createScoreSubmission, submitScore } from "@/records/score-submission";

describe("local leaderboard rules", () => {
  it("preserves the completed attempt category without serializing it into a ranked row", () => {
    const submission = createScoreSubmission(50, "simplified");
    const board = insertRecord("First", 100, EMPTY_LEADERBOARD);
    const result = submitScore(submission, "Second", board);
    expect(result.submission).toEqual({ score: 50, category: "simplified", submitted: true });
    expect(result.rank).toBe(2);
    expect(result.board.records[1]).toEqual({ name: "Second", score: 50 });
  });
  it("normalizes names and keeps equal scores ahead of a newly inserted tie", () => {
    const first = insertRecord("  Ada  ", 42, EMPTY_LEADERBOARD);
    const board = insertRecord("Lin", 42, first);
    expect(board.records.map((record) => record.name)).toEqual(["Ada", "Lin"]);
  });

  it("requires a strictly higher score than tenth place", () => {
    const full = { version: 1 as const, records: Array.from({ length: 10 }, (_, i) => ({ name: `N${i}`, score: 100 - i })) };
    expect(qualifies(91, full)).toBe(false);
    expect(qualifies(92, full)).toBe(true);
    expect(insertRecord("Winner", 92, full).records[9].name).toBe("Winner");
  });

  it("rejects blank names, invalid scores and repeated submissions", () => {
    const initial = createScoreSubmission(50);
    expect(submitScore(initial, " ", EMPTY_LEADERBOARD).submission.submitted).toBe(false);
    const result = submitScore(initial, "A", EMPTY_LEADERBOARD);
    expect(result.submission.submitted).toBe(true);
    expect(submitScore(result.submission, "B", result.board).board.records).toHaveLength(1);
  });

  it("revalidates eligibility against the current full board at submission time", () => {
    const submission = createScoreSubmission(50);
    const board = { version: 1 as const, records: Array.from({ length: 10 }, (_, i) => ({ name: `N${i}`, score: 100 - i * 5 })) };
    expect(qualifies(50, EMPTY_LEADERBOARD)).toBe(true);
    const result = submitScore(submission, "Late", board);
    expect(result.submission.submitted).toBe(false);
    expect(result.rank).toBeNull();
    expect(result.board).toBe(board);
  });

  it("recovers valid records from a damaged payload and caps at ten", () => {
    const records = Array.from({ length: 12 }, (_, i) => ({ name: `P${i}`, score: i }));
    const decoded = decodeLeaderboard(JSON.stringify({ version: 1, records: [...records, null, { name: "", score: 7 }] }));
    expect(decoded.records).toHaveLength(10);
    expect(decoded.records[0].score).toBe(11);
  });
});
