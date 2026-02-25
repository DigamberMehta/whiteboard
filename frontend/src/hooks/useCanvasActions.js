import { useCallback } from "react";

/**
 * Hook for canvas action methods: undo, redo, clear, download, etc.
 */
export function useCanvasActions(
  canvasRef,
  elements,
  setElements,
  redoStack,
  setRedoStack,
) {
  const undo = useCallback(() => {
    if (elements.length === 0) return;
    const newElements = [...elements];
    const last = newElements.pop();
    setRedoStack((prev) => [last, ...prev]);
    setElements(newElements);
  }, [elements, setRedoStack, setElements]);

  const redo = useCallback(() => {
    if (redoStack.length === 0) return;
    const [next, ...rest] = redoStack;
    setRedoStack(rest);
    setElements((prev) => [...prev, next]);
  }, [redoStack, setRedoStack, setElements]);

  const clearCanvas = useCallback(() => {
    if (elements.length === 0) return;
    setRedoStack([]);
    setElements([]);
  }, [elements, setRedoStack, setElements]);

  const removeLatestDots = useCallback(() => {
    let actualRemoved = 0;
    const newEls = [...elements];
    // A double click creates exactly 2 distinct dots (two pointerdown -> pointerup cycles).
    // Sometimes 1 if the browser native double-click is fast. We check the last 2 elements.
    for (let i = 0; i < 2; i++) {
      if (newEls.length > 0) {
        const last = newEls[newEls.length - 1];
        // Very short paths are accidental dots
        if (
          (last.type === "pen" || last.type === "eraser_precision") &&
          last.points &&
          last.points.length <= 3
        ) {
          const removed = newEls.pop();
          setRedoStack((r) => [removed, ...r]);
          actualRemoved++;
        }
      }
    }

    if (actualRemoved > 0) {
      setElements(newEls);
    }
    return actualRemoved;
  }, [elements, setRedoStack, setElements]);

  const downloadCanvas = useCallback(
    (format = "png") => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const link = document.createElement("a");
      link.download = `whiteboard.${format}`;
      link.href = canvas.toDataURL(`image/${format}`);
      link.click();
    },
    [canvasRef],
  );

  return {
    undo,
    redo,
    clearCanvas,
    removeLatestDots,
    downloadCanvas,
  };
}
