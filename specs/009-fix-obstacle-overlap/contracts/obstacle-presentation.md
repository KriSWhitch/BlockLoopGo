# Player-Facing Contract: Obstacle Presentation

| Situation | Observable behavior |
|-----------|---------------------|
| A bird is already in flight and another obstacle appears. | The newcomer appears as a separate silhouette and never passes through the visible bird. The same guarantee applies to all supported same-type and mixed pairings. |
| A mixed ground/air encounter is visible. | Distinct obstacles may share an angular position when their actual footprints are separate. Each retains its own collision region and the encounter still offers its certified response. |
| Obstacles converge, pass the track seam, or remain visible through a resize. | No visible overlap or simultaneous collision-region intersection. No obstacle is hidden, reordered, or clipped against another to mask a conflict. |
| An overlap would result from initial placement, extended visibility or a revised approach. | The invalid proposal is never published. A valid alternative may be admitted only if it preserves visibility lead, warning timing, route safety and cadence rules. |
| The preferred Standard position conflicts with an existing obstacle. | Try eligible patterns at other allowed positions before reporting exhaustion. If the bounded search cannot certify an encounter by the existing deadline, the accessible cadence-failure status ends the run. This is not a cadence pass. Simplified retains its existing retry behavior. |
| An obstacle's actual first appearance would leave too little time to react. | Restore the full lead by safely delaying the response or contact. If this would break another guarantee, defer or reject the encounter rather than allow an immediately unavoidable contact. |
| The player uses standard controls or accessibility features. | Jump by keyboard, mouse, or touch and grounded passage without input are unchanged. Existing cues, non-color obstacle distinctions, scoring and player-contact outcomes remain intact. |

No new HTTP API, settings, controls, storage format, or public debugging surface.
