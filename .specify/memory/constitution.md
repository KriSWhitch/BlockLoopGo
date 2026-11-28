<!--
Sync Impact Report
Version change: 1.0.0 -> 1.1.0
Modified sections: Product and Technical Constraints; require TypeScript and Tailwind CSS
Added sections: none
Removed sections: none
Follow-up: update the active feature plan and tasks to reflect the project-wide stack constraints
-->

# Block Loop Go Constitution

## Core Principles

### I. Client-Only Initial Release
The initial release MUST run without a backend, user accounts, or server synchronization.
Scores and settings MUST be stored locally in the browser. The specific browser storage
mechanism MUST be selected during planning, based on the data and recovery requirements of
the feature.

### II. English-First, Localization-Ready Project
All project-authored text, identifiers, documentation, source comments, and user-facing text in
the initial release MUST be in English. The initial release MUST NOT include a Russian
interface or a language selector unless separately approved. New user-facing text MUST be
structured so that future English and Russian localization can be added without changing
gameplay rules.

### III. Responsive and Accessible Interaction
Every feature affecting play MUST be specified and verified for both phone-sized and larger
screens. Essential gameplay information MUST NOT be communicated by color alone. Feature
specifications MUST state the supported interaction and accessibility expectations for the
change before implementation begins.

### IV. Explicitly Bounded Difficulty
Any gameplay progression that increases speed, obstacle density, or another difficulty
variable MUST define an explicit maximum in its feature specification. Acceptance criteria
MUST verify that progression stops at that maximum; unbounded difficulty growth is prohibited.

### V. Verifiable Outcomes and Deliberate Simplicity
Changes to gameplay behavior MUST have observable acceptance criteria and appropriate
verification. The implementation MUST use the simplest approach that satisfies the approved
requirements. Future capabilities MUST NOT be prebuilt without an approved specification.

## Product and Technical Constraints

- The application MUST use React.js and Next.js.
- Application source code MUST use TypeScript.
- Application styling MUST use Tailwind CSS.
- The initial product scope is the endless game mode. Campaign and level-selection modes are
	deferred until separately specified and approved.
- Scores and settings are local browser data in the initial release; no server-side storage,
	account system, or synchronization is in scope.
- The initial interface is English-only. Future English/Russian language selection is a
	separate feature and is not part of the initial release.
- Detailed gameplay rules, visual design, progression thresholds, and leaderboard behavior
	belong in feature specifications and plans, not in this constitution.

## Development and Quality Workflow

- Each feature MUST begin with a user-value-focused specification and testable acceptance
	criteria. Important unresolved product decisions MUST be clarified before planning.
- The plan and tasks MUST be reviewed against the approved specification and this constitution
	before implementation. Material inconsistencies MUST be resolved before proceeding.
- Implementation MUST be verified against the feature's acceptance criteria using the
	applicable automated checks and documented manual checks.
- Reviews MUST consider the supported screen sizes, accessibility requirements, and local-only
	data constraints whenever a change affects those areas.

## Governance

This constitution takes precedence over project practices that conflict with it. A feature
specification or plan MUST NOT silently weaken a constitutional rule. If a requirement appears
to conflict with this constitution, work MUST pause for an explicit decision: revise the
requirement or amend the constitution.

Amendments require project-owner approval, a documented rationale, an update to the affected
principles or constraints, and review of any specifications or plans affected by the change.
Constitution versions follow semantic versioning: MAJOR for incompatible principle changes,
MINOR for added or materially expanded principles, and PATCH for non-semantic clarification
or wording changes. The project owner and reviewers MUST verify compliance during specification
and plan review and again before a feature is declared complete.

**Version**: 1.1.0 | **Ratified**: 2026-11-28 | **Last Amended**: 2026-11-28
