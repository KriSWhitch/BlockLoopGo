# Feature 005 device and assistive-technology validation (T034)

| Required run | Status | Missing evidence |
| --- | --- | --- |
| Physical Android, Chrome | Not Run | No physical Android test session. Record model, OS/browser versions, viewport, touch behavior, refresh rate, and cadence with several hazards. |
| Physical iPhone, Safari | Not Run | No physical iPhone test session. Record the same evidence in both orientations. Playwright's mobile WebKit project is not iOS Safari. |
| Representative desktop, keyboard and mouse | Not Run | Automated desktop coverage exists, but no real-display 60 Hz trail/rolling footage or frame-cadence measurement was collected. |
| NVDA with Firefox, keyboard only, playfield hidden | Not Run | No NVDA/Firefox session. Verify actual spoken warnings and timing, notices off, all six Simplified clearances, and two renewals of the same approach. DOM publication is not proof of speech. |

Use the [quickstart](./quickstart.md) for the acceptance sequences. These checks are required for release validation; none are failures or passes until the corresponding run is performed.
