# Data Model: Accessibility Visual Refinement

This feature reuses existing persisted preferences and adds no server-side or long-lived data.

## Accessibility Preferences

The existing preference record retains:

| Field | Type | Default | Validation | Behavior |
|---|---|---:|---|---|
| `AccessibilityPreferences.resumeAssistance` | Boolean | `false` | Boolean values only | Enables eligible safe-setback resume behavior |
| `AccessibilityPreferences.onScreenObstacleNotices` | Boolean | `true` | Boolean values only | Shows or hides visual obstacle notices without changing spoken cues |
| `AccessibilityPreferences.theme` | `dark` or `light` | `dark` | Existing supported values | Selects the base appearance |
| `AccessibilityPreferences.highContrast` | Boolean | `false` | Boolean values only | Selects the contrast variant for the current theme |

Preferences continue to be stored locally using the existing versioned settings record. Malformed or unavailable saved preferences retain the existing fallback behavior.

## Assisted Resume Checkpoint

This is transient run state and is not persisted.

| Field | Meaning | Invariant |
|---|---|---|
| `AssistedResumeCheckpoint.encounterId` | The next already-announced encounter requiring a jump | Must remain the same through the assisted approach |
| `AssistedResumeCheckpoint.eligible` | Whether the player is grounded and neutral, has not jumped for this encounter, and remains within its safe start opportunity | If false, use ordinary Resume |
| `AssistedResumeCheckpoint.safeApproachPosition` | A position before the same encounter from which its full response opportunity is available | Must not resume with the obstacle already at an unsafe distance |
| `AssistedResumeCheckpoint.preservedProgress` | Score, tier, painted progress, and completed-lap rewards at pause time | Does not decrease or gain duplicate rewards |
| `AssistedResumeCheckpoint.replayedSegment` | The travel needed to reach the renewed encounter | Does not earn survival points, paint, or another lap reward |
| `AssistedResumeCheckpoint.neighborPromises` | Other already-announced encounters and their cue/response windows | Remain unchanged. If not preservable, use ordinary Resume |

### Assisted Resume State Transitions

1. `Active` → `Paused`: capture the eligible encounter and progress checkpoint when the existing eligibility rules pass.
2. `Paused` → `Ordinary Resume`: selected when assistance is disabled, the checkpoint is ineligible, or safe renewal would violate a neighbor promise or cadence constraint.
3. `Paused` → `Assisted Approach`: return to the safe point before the same encounter, issue a fresh early warning, and exclude replayed travel from rewards.
4. `Assisted Approach` → `Normal Response`: after the fresh warning and full response opportunity are available, continue ordinary scoring and movement.

## Encounter Cue

| Attribute | Meaning | Validation |
|---|---|---|
| `EncounterCue.encounterId` | Associates cue with its obstacle encounter | Stable for an assisted renewal |
| `EncounterCue.approachRevision` | Distinguishes the fresh approach from the original approach | Increases for a renewed approach |
| `EncounterCue.stage` | Early warning, jump-window opening/near signal, or no-action near signal | Ordered by encounter publication and stage |
| `EncounterCue.publishedAt` | Time the app actually publishes the cue | Warning lead is measured from this event |
| `EncounterCue.text` | Short player-facing description | English, no more than eight words, plain language |
| `EncounterCue.response` | Jump or remain grounded | Early cue identifies the correct response. No-action close cues never ask for a jump |

For jump encounters, the opening/timing cue also serves as the near signal. Do not emit a duplicate alert for that moment. No-action encounters receive a separate close signal at angular passage start.

## Appearance Variant

| Attribute | Meaning | Validation |
|---|---|---|
| `AppearanceVariant.theme` | Light or Dark base palette | Existing user preference |
| `AppearanceVariant.highContrast` | Standard or High Contrast | Existing user preference |
| `AppearanceVariant.surfaceColors` | Background, track, painted track, ball, and obstacle fills | Objects remain distinguishable without hue alone |
| `AppearanceVariant.outlineColor` | Independent visible boundary/detail color | Light variants use dark outlines. Dark palette values remain unchanged |
| `AppearanceVariant.textAndFocusColors` | Interface text, control boundaries, and focus indication | Meet the feature's contrast targets against the appropriate adjacent or unfocused state |

Appearance validation covers both Light variants and confirms no change to either Dark variant.
