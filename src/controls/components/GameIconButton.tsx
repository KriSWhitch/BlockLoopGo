import type { GameIconButtonProps } from "../types/controls";

const paths = {
  pause: "M9 5H6v14h3z M18 5h-3v14h3z",
  play: "M8 5l12 7-12 7z",
  settings: "M9 3h6l.6 2.4 2 .9 2.2-1.1 3 5.2-1.7 1.7v2l1.7 1.7-3 5.2-2.2-1.1-2 .9-.6 2.4H9l-.6-2.4-2-.9-2.2 1.1-3-5.2 1.7-1.7v-2l-1.7-1.7 3-5.2 2.2 1.1 2-.9z",
} as const;

export function GameIconButton({ icon, label, ...props }: GameIconButtonProps) {
  return (
    <button {...props} type="button" aria-label={label} title={label}
      className={`game-action pointer-events-auto inline-grid size-11 shrink-0 place-items-center p-0 ${props.className ?? ""}`}>
      <svg viewBox={icon === "settings" ? "0 1 24 24" : "0 0 24 24"} className="size-5" aria-hidden="true" focusable="false">
        <path d={paths[icon]} fill={icon === "settings" ? "none" : "currentColor"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
        {icon === "settings" && <circle cx="12" cy="13" r="3.1" fill="none" stroke="currentColor" strokeWidth="1.6" />}
      </svg>
    </button>
  );
}
