import type { ComponentProps } from "react";

export type InputOwner = "space" | number;

export interface JumpControlProps {
  run: { inputDown(): void; inputUp(): void };
}

export interface GameIconButtonProps extends Omit<ComponentProps<"button">, "children" | "aria-label"> {
  icon: "pause" | "play" | "settings";
  label: string;
}