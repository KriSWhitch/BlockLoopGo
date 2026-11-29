import type { PlayfieldPalette } from "../types/playfield";

export function getPlayfieldPalette(element: HTMLElement): PlayfieldPalette {
  const styles = getComputedStyle(element);
  const color = (name: string) => styles.getPropertyValue(name).trim();
  return {
    surface: color("--surface"),
    outline: color("--outline"),
    track: color("--track"),
    ball: color("--ball"),
    obstacle: color("--obstacle"),
    paint: color("--paint"),
  };
}
