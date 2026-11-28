# Data Model: Endless Run Gameplay

## Runtime Entities

| Entity | Fields | Relationships and invariants |
| --- | --- | --- |
| Run | `state`, `activeElapsedMs`, `scoringElapsedMs`, `unscoredApproachMs`, `score`, `tier`, `pauseReason`, `finalScore`, `scoreSubmission` | Owns one player and at most one pending encounter. Time and movement advance only in `active`. `scoringElapsedMs` starts at zero and advances only for active time not covered by `unscoredApproachMs`, a nonnegative remaining duration that starts at zero, accumulates added approach delays, and is consumed only during active play. Score derives from scoring time and freezes once in `ended`. A completed run can be submitted at most once. |
| Player Character | `angle`, `radialOffset`, `jumpPhase`, `jumpStartedAt`, `inputHeld` | Angle wraps around the track. Only a grounded press begins a jump. Held input modifies ascent within the limits defined in [research.md](research.md). |
| Difficulty Tier | `scoreThreshold`, `turnsPerSecond`, `minEncounterSpacingMs`, `allowedPatterns` | Five immutable definitions. Select the tier when scheduling the next encounter; the final tier has no successor. |
| Obstacle Pattern | `id`, `clearanceInTrackRadii`, `requiredResponse`, `warningTextKey` | Two definitions: low barrier and tall barrier. Copy is presentation data; the model emits pattern and response identifiers. |
| Obstacle Encounter | `patternId`, `centerAtActiveMs`, `trackAngle`, `warningIssued`, `timingMarkerIssued` | Warning, action window and collision interval use the same encounter and active clock. Retire on pass; overlap without sufficient clearance ends the run. |

### State Transitions

- `ready -> active`: Start initializes a fresh run and encounter schedule.
- `active -> paused`: Manual Pause or hidden document freezes simulation and releases held input; run state remains in memory.
- `paused -> active`: Explicit Resume with visible document; if a warned encounter is pending, the ready countdown runs while paused. Backgrounding cancels that countdown and still requires explicit Resume. Rebase the frame clock when play resumes. On eligible assisted Resume, re-time and reposition only the pending encounter, re-arm its timing marker, and add the delay to `Run.unscoredApproachMs` without rewinding `Run.activeElapsedMs` or changing the score or tier. Otherwise, leave the encounter schedule and jump progress intact.
- `active -> ended`: Collision freezes the score and evaluates leaderboard eligibility. No name is collected unless the run qualifies.
- `ended -> active`: Restart creates fresh run state and discards any unsubmitted previous result. Saved records and settings remain.

## Persistent Entities

| Entity | Fields | Validation and lifetime |
| --- | --- | --- |
| Local Score Record | `name`, `score` | Trim name and reject blanks; display as plain text. Score is a finite nonnegative integer. One entry represents one saved run, not the player's overall best. |
| Local Leaderboard | `version`, `records` | Current version `1`; up to ten records sorted by descending score. Rank is derived from list position. Keep existing equal scores ahead of a newly accepted tie. |
| Local Settings | `version`, `highContrast`, `reducedMotion`, `resumeAssistance` | Current version `1`. `highContrast` defaults to false. `reducedMotion` is boolean or null; null means follow system preference. `resumeAssistance` is boolean and defaults to false. Only Resume Assistance affects gameplay, and only on explicit Resume. |

Keys: `block-loop-go:leaderboard` and `block-loop-go:settings`. Validate each payload independently. Missing payloads use defaults; invalid or unavailable storage does not stop the game. Keep in-page values on write failure and communicate that they may not survive reload.

### Ranking Rules

With fewer than ten entries, any completed run may be submitted. With ten entries, reject scores equal to or below the tenth score; check eligibility again on submission. Insert an accepted entry in descending order after any equal scores, then retain the first ten. Never save a record without an explicit valid submission.