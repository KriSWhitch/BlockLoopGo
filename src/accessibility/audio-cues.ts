"use client";

import type { AudioCueController } from "./types/cues";

export function createAudioCueController(): AudioCueController {
  let context: AudioContext | null = null;
  return {
    async unlock() {
      try {
        if (typeof window === "undefined" || !("AudioContext" in window)) return false;
        context ??= new AudioContext();
        if (context.state === "suspended") await context.resume();
        return context.state === "running";
      } catch {
        return false;
      }
    },
    playMarker() {
      if (!context || context.state !== "running") return false;
      try {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.frequency.value = 880;
        gain.gain.setValueAtTime(0.18, context.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.12);
        oscillator.connect(gain).connect(context.destination);
        oscillator.start();
        oscillator.stop(context.currentTime + 0.12);
        return true;
      } catch {
        return false;
      }
    },
    destroy() {
      if (context) void context.close();
      context = null;
    },
  };
}
