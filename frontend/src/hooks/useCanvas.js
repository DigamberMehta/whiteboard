import { useState, useEffect, useCallback, useRef } from "react";
import { useCanvasRender } from "./useCanvasRender";
import { useCanvasEvents } from "./useCanvasEvents";
import { useCanvasActions } from "./useCanvasActions";

/**
 * Main canvas hook - orchestrates rendering, events, and actions.
 */
export function useCanvas(
  settings,
  onElementAdded,
  emit,
  roomId,
  setTextInput,
) {
  const canvasRef = useRef(null);
  const overlayRef = useRef(null);

  // State
  const [elements, setElements] = useState([]);
  const [redoStack, setRedoStack] = useState([]);

  // Sub-hooks
  const { render, rafId } = useCanvasRender(canvasRef);
  const {
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    currentElement,
    isDrawing,
  } = useCanvasEvents(
    canvasRef,
    overlayRef,
    settings,
    elements,
    setElements,
    setRedoStack,
    render,
    rafId,
    onElementAdded,
    emit,
    roomId,
    setTextInput,
  );

  const { undo, redo, clearCanvas, removeLatestDots, downloadCanvas } =
    useCanvasActions(canvasRef, elements, setElements, redoStack, setRedoStack);

  // ─── Auto-render when elements change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    render(canvas.getContext("2d"), elements, currentElement.current);
  }, [elements, render]);

  // ─── Cleanup expired lasers
  useEffect(() => {
    const interval = setInterval(() => {
      setElements((prev) => {
        if (!prev) return prev;
        const now = Date.now();
        const filtered = prev.filter((el) => {
          if (el.type !== "laser") return true;
          if (!el.points || el.points.length === 0) return false;
          const lastPoint = el.points[el.points.length - 1];
          return now - (lastPoint.time || now) < 2500;
        });
        return filtered.length === prev.length ? prev : filtered;
      });
    }, 1000);
    return () => {
      clearInterval(interval);
      if (rafId.current !== null) {
        cancelAnimationFrame(rafId.current);
      }
    };
  }, []);

  // ─── Canvas resize handler
  useEffect(() => {
    const handleResize = () => {
      const c = canvasRef.current;
      const o = overlayRef.current;
      const dpr = window.devicePixelRatio || 1;
      if (c) {
        c.width = window.innerWidth * dpr;
        c.height = window.innerHeight * dpr;
        c.style.width = `${window.innerWidth}px`;
        c.style.height = `${window.innerHeight}px`;
        render(c.getContext("2d"), elements, currentElement.current);
      }
      if (o) {
        o.width = window.innerWidth * dpr;
        o.height = window.innerHeight * dpr;
        o.style.width = `${window.innerWidth}px`;
        o.style.height = `${window.innerHeight}px`;
        const octx = o.getContext("2d");
        octx.setTransform(1, 0, 0, 1, 0, 0);
        octx.scale(dpr, dpr);
      }
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, [elements, render]);

  // ─── Add element (for socket receive)
  const addElement = useCallback((element) => {
    if (element) setElements((prev) => [...prev, element]);
  }, []);

  return {
    canvasRef,
    overlayRef,
    undo,
    redo,
    clearCanvas,
    downloadCanvas,
    removeLatestDots,
    elements,
    canUndo: elements.length > 0,
    canRedo: redoStack.length > 0,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    addElement,
    setElements,
  };
}
