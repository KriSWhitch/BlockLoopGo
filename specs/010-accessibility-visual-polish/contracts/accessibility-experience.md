# Accessibility Experience Contract

This is an internal user-interface contract. The feature adds no external API or service.

## Settings

- Resume Assistance is off by default and remains a separate setting.
- On-screen obstacle notices are on by default.
- Existing local persistence and fallback behavior remain in effect.
- Turning off visual notices affects only their on-screen presentation.

## Resume

- Pause remains explicit. Resuming without assistance continues ordinary resume behavior.
- Assistance is eligible only for an already-announced jump encounter while the player is grounded and neutral, has not begun a jump for that encounter, and has not passed the safe start opportunity.
- On an eligible assisted resume, return to a safe approach point before the same encounter. Repeat its early warning and provide its complete safe response opportunity.
- Preserve score, tier, painted progress, completed-lap rewards, and the identity and order of all other promised encounters.
- The replayed segment earns no points, paint, or duplicate lap reward.
- If safe renewal would violate a neighbor promise or pacing constraint, use ordinary Resume without modifying the existing schedule.
- Disabled or ineligible assistance does not set the player back or alter the schedule.

## Cue Sequence

| Stage | When | Meaning |
|---|---|---|
| Early warning | At the established warning publication point | Names every obstacle and gives the needed response in brief, plain language |
| Jump opening / near signal | At the opening of the full safe jump response opportunity | Uses one concise cue to indicate closeness and the immediate jump opportunity |
| No-action near signal | At the established start of angular passage | Indicates the obstacle is close without instructing the player to jump |

- Each cue contains no more than eight words.
- Combined encounters identify both obstacles.
- The app preserves encounter order and measures warning lead from actual publication.
- The on-screen toggle hides only visual notices. Spoken warnings and near/action-opening information remain available and ordered.
- A near/action-opening signal does not shorten or consume the response opportunity.

## Visual Presentation

- Both Light variants use a light surface, a legible distinction between painted and unpainted track, a distinctive ball and obstacle fill, and dark visible outlines.
- Normal text uses at least 4.5:1 contrast. High Contrast primary text uses the project's 7:1 target. Essential graphical objects and control boundaries use at least 3:1 against adjacent colors. Focus-indicator contrast is checked between focused and unfocused states at 3:1 or better.
- Essential distinctions do not depend on hue alone.
- Both Dark variants retain their existing palette.
- The cues, controls, and playfield remain usable in phone portrait, phone landscape, and desktop layouts.
