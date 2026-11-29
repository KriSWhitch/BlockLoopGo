export interface AnnouncementsProps {
  status: string;
  obstacle: { id: number; text: string } | null;
  scoreMessage: string;
  recordMessage: string;
  completion: { cycle: number; message: string } | null;
  encounterOutput?: {
    warnings: readonly PublishedAnnouncement[];
    timing: PublishedAnnouncement | null;
  };
}

export interface PublishedAnnouncement {
  text: string;
  encounterId: number;
  approachRevision: number;
  publishedAtMs: number;
}

export interface AudioCueController {
  unlock(): Promise<boolean>;
  playMarker(): boolean;
  destroy(): void;
}