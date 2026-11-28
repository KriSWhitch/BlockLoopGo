"use client";

import { useEffect, useRef, useCallback } from "react";

export interface JumpControlProps {
  onJumpStart: () => void;
  onJumpEnd: () => void;
  disabled?: boolean;
}

export function JumpControl({ onJumpStart, onJumpEnd, disabled = false }: JumpControlProps) {
  const isHeldRef = useRef(false);
  const hasStartedRef = useRef(false);

  const handleJumpStart = useCallback(() => {
    if (disabled || isHeldRef.current || hasStartedRef.current) return;
    
    isHeldRef.current = true;
    hasStartedRef.current = true;
    onJumpStart();
  }, [disabled, onJumpStart]);

  const handleJumpEnd = useCallback(() => {
    if (!isHeldRef.current) return;
    
    isHeldRef.current = false;
    onJumpEnd();
  }, [onJumpEnd]);

  // Keyboard handling (Space key)
  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handleJumpStart();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === "Space") {
        e.preventDefault();
        handleJumpEnd();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("keyup", handleKeyUp);
    };
  }, [disabled, handleJumpStart, handleJumpEnd]);

  // Touch/pointer handling
  useEffect(() => {
    if (disabled) return;

    const handlePointerDown = (e: PointerEvent) => {
      // Only handle primary pointer (touch or mouse)
      if (e.isPrimary) {
        handleJumpStart();
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (e.isPrimary) {
        handleJumpEnd();
      }
    };

    const handlePointerCancel = (e: PointerEvent) => {
      if (e.isPrimary) {
        handleJumpEnd();
      }
    };

    // Attach to window for global capture
    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("pointerup", handlePointerUp);
    document.addEventListener("pointercancel", handlePointerCancel);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("pointercancel", handlePointerCancel);
    };
  }, [disabled, handleJumpStart, handleJumpEnd]);

  return (
    <button
      className="jump-control"
      onPointerDown={!disabled ? () => handleJumpStart() : undefined}
      onPointerUp={!disabled ? () => handleJumpEnd() : undefined}
      onPointerCancel={!disabled ? () => handleJumpEnd() : undefined}
      disabled={disabled}
      aria-label="Jump"
    >
      Jump
    </button>
  );
}
