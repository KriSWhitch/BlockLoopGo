"use client";

import type { AnnouncementsProps, PublishedAnnouncement } from "./types/cues";

function cueSpan(cue: PublishedAnnouncement) {
  return <span key={`${cue.encounterId}:${cue.approachRevision}`} data-approach-revision={cue.approachRevision}
    data-published-at={cue.publishedAtMs}>{cue.text}</span>;
}

export function Announcements({ status, obstacle, scoreMessage, recordMessage, completion, encounterOutput }: AnnouncementsProps) {
  return (
    <div className="sr-only">
      <p role="status" aria-live="polite" aria-atomic="true">{status}</p>
      <p role="alert" aria-live="assertive" aria-atomic="true" aria-relevant="additions text">
        {obstacle && <span key={obstacle.id}>{obstacle.text}</span>}
      </p>
      {encounterOutput && <>
        <div role="log" aria-label="Obstacle warnings" aria-live="polite" aria-relevant="additions">
          {encounterOutput.warnings.map(cueSpan)}
        </div>
        <p role="status" aria-label="Obstacle timing" aria-live="polite" aria-atomic="true">
          {encounterOutput.timing && cueSpan(encounterOutput.timing)}
        </p>
      </>}
      <p role="status" aria-live="polite" aria-atomic="true">{scoreMessage}</p>
      <p role="status" aria-live="polite" aria-atomic="true">{recordMessage}</p>
      <p role="status" aria-live="polite" aria-atomic="true" aria-relevant="additions text" className="track-completion">
        {completion && <span key={completion.cycle}>{completion.message}</span>}
      </p>
    </div>
  );
}
