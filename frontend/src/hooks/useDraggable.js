import { useState, useRef, useCallback } from "react";

/**
 * Hook for draggable windows/components.
 * Tracks position and handles drag logic.
 */
export function useDraggable(initialX = 0, initialY = 0) {
  const [pos, setPos] = useState({ x: initialX, y: initialY });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef(null);
  const offsetRef = useRef({ x: 0, y: 0 });

  const handleMouseDown = useCallback((e) => {
    if (e.button !== 0) return; // Only left click
    if (dragRef.current && !dragRef.current.contains(e.target)) return;

    setIsDragging(true);
    const rect = dragRef.current?.getBoundingClientRect() || {
      left: 0,
      top: 0,
    };
    offsetRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  }, []);

  const handleMouseMove = useCallback(
    (e) => {
      if (!isDragging) return;
      setPos({
        x: e.clientX - offsetRef.current.x,
        y: e.clientY - offsetRef.current.y,
      });
    },
    [isDragging],
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  return {
    pos,
    setPos,
    isDragging,
    dragRef,
    handleMouseDown,
    handleMouseMove,
    handleMouseUp,
  };
}
