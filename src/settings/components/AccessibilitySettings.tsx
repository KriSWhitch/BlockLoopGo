"use client";

import type { AccessibilitySettingsProps } from "../types/settings";

export function AccessibilitySettings({ settings, onChange }: AccessibilitySettingsProps) {
  return (
    <fieldset className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border border-[var(--border)] p-3">
      <legend className="px-1">Accessibility settings</legend>
      <label htmlFor="difficulty">Difficulty</label>
      <select className="min-h-11 border border-[var(--border)] bg-[var(--surface)] px-2 text-[var(--ink)]" id="difficulty" aria-describedby="difficulty-note" value={settings.difficulty}
        onChange={(event) => onChange({ ...settings, difficulty: event.target.value === "simplified" ? "simplified" : "standard" })}>
        <option value="standard">Standard</option><option value="simplified">Simplified</option>
      </select>
      <p className="col-span-2 m-0 text-sm" id="difficulty-note">Applies to the next attempt.</p>
      <label className="col-span-2 flex min-h-11 items-center gap-2"><input type="checkbox" checked={settings.onScreenObstacleNotices}
        onChange={(event) => onChange({ ...settings, onScreenObstacleNotices: event.target.checked })} /> On-screen obstacle notices</label>
      <label htmlFor="theme">Theme</label>
      <select className="min-h-11 border border-[var(--border)] bg-[var(--surface)] px-2 text-[var(--ink)]" id="theme" value={settings.theme} onChange={(event) => onChange({ ...settings, theme: event.target.value === "light" ? "light" : "dark" })}>
        <option value="dark">Dark</option><option value="light">Light</option>
      </select>
      <label className="col-span-2 flex min-h-11 items-center gap-2"><input type="checkbox" checked={settings.highContrast} onChange={(event) => onChange({ ...settings, highContrast: event.target.checked })} /> High contrast</label>
      <label htmlFor="reduced-motion">Reduced motion</label>
      <select className="min-h-11 border border-[var(--muted)] bg-[var(--surface)] px-2 text-[var(--ink)]" id="reduced-motion" value={settings.reducedMotion === null ? "system" : settings.reducedMotion ? "on" : "off"} onChange={(event) => onChange({ ...settings, reducedMotion: event.target.value === "system" ? null : event.target.value === "on" })}>
        <option value="system">Follow system</option><option value="on">On</option><option value="off">Off</option>
      </select>
      <label className="col-span-2 flex min-h-11 items-center gap-2"><input type="checkbox" checked={settings.resumeAssistance} onChange={(event) => onChange({ ...settings, resumeAssistance: event.target.checked })} /> Resume Assistance</label>
    </fieldset>
  );
}
