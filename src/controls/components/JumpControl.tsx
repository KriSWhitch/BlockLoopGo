"use client";

import { useEffect, useRef } from "react";
import type { InputOwner, JumpControlProps } from "../types/controls";

export function JumpControl({ run }: JumpControlProps) {
  const ref = useRef<HTMLButtonElement>(null);
  const owner = useRef<InputOwner | null>(null);

  function release(expected?: InputOwner) {
    const current = owner.current;
    if (current === null || (expected !== undefined && expected !== current)) return;
    owner.current = null;
    run.inputUp();
    if (typeof current === "number" && ref.current?.hasPointerCapture(current)) ref.current.releasePointerCapture(current);
  }

  useEffect(() => {
    const down = (event: KeyboardEvent) => {
      if (ref.current === document.activeElement) ref.current?.removeAttribute("data-pointer-focus");
      if (event.code !== "Space" || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = event.target;
      if (target instanceof HTMLElement && target !== ref.current &&
        (target.isContentEditable || target.closest("button, a[href], input, select, textarea, summary, [role='button'], [role='checkbox'], [role='slider'], [tabindex]:not([tabindex='-1'])"))) return;
      event.preventDefault();
      if (event.repeat || owner.current !== null) return;
      owner.current = "space";
      run.inputDown();
    };
    const up = (event: KeyboardEvent) => {
      if (event.code !== "Space" || owner.current !== "space") return;
      event.preventDefault();
      release("space");
    };
    const cancel = () => release();
    const visibility = () => { if (document.hidden) cancel(); };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", cancel);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      cancel();
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", cancel);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [run]);

  return (
    <button
      ref={ref}
      id="jump-control"
      type="button"
      className="absolute inset-2 z-20 touch-none rounded-xl border-0 bg-transparent"
      aria-label="Jump"
      aria-describedby="jump-instructions"
      onBlur={(event) => {
        event.currentTarget.removeAttribute("data-pointer-focus");
        release();
      }}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0 || owner.current !== null) return;
        event.currentTarget.setAttribute("data-pointer-focus", "");
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        owner.current = event.pointerId;
        run.inputDown();
      }}
      onPointerUp={(event) => release(event.pointerId)}
      onPointerCancel={(event) => release(event.pointerId)}
      onLostPointerCapture={(event) => release(event.pointerId)}
      onClick={(event) => {
        if (event.detail !== 0 || owner.current !== null) return;
        run.inputDown();
        run.inputUp();
      }}
    />
  );
}
