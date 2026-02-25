import { useCallback, useRef } from "react";
import { TOOLS, ERASER_TYPES } from "../constants/tools";
import {
  recognizeShape,
  applyPenStyle,
  drawShape,
  getElementBounds,
  isPointInElement,
} from "../utils/canvasUtils";

/**
 * Hook for canvas pointer event handlers.
 */
export function useCanvasEvents(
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
) {
  const isDrawing = useRef(false);
  const currentElement = useRef(null);
  const startPos = useRef({ x: 0, y: 0 });
  const holdTimeout = useRef(null);

  // Image manipulation tracking
  const selectedImageId = useRef(null);
  const draggingHandle = useRef(null); // "move", "corner-0", "corner-1", etc., or null
  const dragStartImage = useRef(null); // Store original element being dragged
  const dragStartPos = useRef({ x: 0, y: 0 }); // Store pointer position at drag start
  const dragStartElements = useRef(null); // Store all selected elements at drag start

  const getPos = useCallback((e) => {
    const rect = canvasRef.current.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: cx - rect.left, y: cy - rect.top };
  }, []);

  /**
   * Helper: Detect if point clicks on an image or its resize handles.
   * Returns { image, handleType } or null
   */
  const getImageAtPoint = useCallback(
    (pos) => {
      // Check from last to first (top to bottom in rendering order)
      for (let i = elements.length - 1; i >= 0; i--) {
        const el = elements[i];
        if (el.type !== "image") continue;

        const { x, y, width, height } = el;
        const handleSize = 8;
        const padding = 2;

        // Check resize handles (8 total)
        const handles = [
          // Corners
          { name: "corner-0", x: x - handleSize / 2, y: y - handleSize / 2 },
          {
            name: "corner-1",
            x: x + width - handleSize / 2,
            y: y - handleSize / 2,
          },
          {
            name: "corner-2",
            x: x + width - handleSize / 2,
            y: y + height - handleSize / 2,
          },
          {
            name: "corner-3",
            x: x - handleSize / 2,
            y: y + height - handleSize / 2,
          },
          // Edges
          {
            name: "edge-top",
            x: x + width / 2 - handleSize / 2,
            y: y - handleSize / 2,
          },
          {
            name: "edge-right",
            x: x + width - handleSize / 2,
            y: y + height / 2 - handleSize / 2,
          },
          {
            name: "edge-bottom",
            x: x + width / 2 - handleSize / 2,
            y: y + height - handleSize / 2,
          },
          {
            name: "edge-left",
            x: x - handleSize / 2,
            y: y + height / 2 - handleSize / 2,
          },
        ];

        for (const handle of handles) {
          if (
            pos.x >= handle.x &&
            pos.x <= handle.x + handleSize &&
            pos.y >= handle.y &&
            pos.y <= handle.y + handleSize
          ) {
            return { image: el, handleType: handle.name };
          }
        }

        // Check image body
        if (
          pos.x >= x - padding &&
          pos.x <= x + width + padding &&
          pos.y >= y - padding &&
          pos.y <= y + height + padding
        ) {
          return { image: el, handleType: "move" };
        }
      }
      return null;
    },
    [elements],
  );

  /**
   * Detect which elements can be selected/manipulated at a point.
   * Only applies when SELECT tool is active.
   * Returns { element, handleType } or null.
   */
  const getSelectableElementAtPoint = useCallback(
    (pos) => {
      // Check from last to first (top to bottom in rendering order)
      for (let i = elements.length - 1; i >= 0; i--) {
        const el = elements[i];

        // For images, check handles first
        if (el.type === "image") {
          const handleSize = 8;
          const padding = 2;
          const { x, y, width, height } = el;

          const handles = [
            { name: "corner-0", x: x - handleSize / 2, y: y - handleSize / 2 },
            {
              name: "corner-1",
              x: x + width - handleSize / 2,
              y: y - handleSize / 2,
            },
            {
              name: "corner-2",
              x: x + width - handleSize / 2,
              y: y + height - handleSize / 2,
            },
            {
              name: "corner-3",
              x: x - handleSize / 2,
              y: y + height - handleSize / 2,
            },
            {
              name: "edge-top",
              x: x + width / 2 - handleSize / 2,
              y: y - handleSize / 2,
            },
            {
              name: "edge-right",
              x: x + width - handleSize / 2,
              y: y + height / 2 - handleSize / 2,
            },
            {
              name: "edge-bottom",
              x: x + width / 2 - handleSize / 2,
              y: y + height - handleSize / 2,
            },
            {
              name: "edge-left",
              x: x - handleSize / 2,
              y: y + height / 2 - handleSize / 2,
            },
          ];

          for (const handle of handles) {
            if (
              pos.x >= handle.x &&
              pos.x <= handle.x + handleSize &&
              pos.y >= handle.y &&
              pos.y <= handle.y + handleSize
            ) {
              return { element: el, handleType: handle.name };
            }
          }

          if (
            pos.x >= x - padding &&
            pos.x <= x + width + padding &&
            pos.y >= y - padding &&
            pos.y <= y + height + padding
          ) {
            return { element: el, handleType: "move" };
          }
        }

        // For other elements, use hit-testing
        if (isPointInElement(pos, el, 6)) {
          // Create handles for bounding box
          const bounds = getElementBounds(el);
          const handleSize = 8;
          const { x, y, width, height } = bounds;

          // Check resize handles
          const handles = [
            { name: "corner-0", x: x - handleSize / 2, y: y - handleSize / 2 },
            {
              name: "corner-1",
              x: x + width - handleSize / 2,
              y: y - handleSize / 2,
            },
            {
              name: "corner-2",
              x: x + width - handleSize / 2,
              y: y + height - handleSize / 2,
            },
            {
              name: "corner-3",
              x: x - handleSize / 2,
              y: y + height - handleSize / 2,
            },
            {
              name: "edge-top",
              x: x + width / 2 - handleSize / 2,
              y: y - handleSize / 2,
            },
            {
              name: "edge-right",
              x: x + width - handleSize / 2,
              y: y + height / 2 - handleSize / 2,
            },
            {
              name: "edge-bottom",
              x: x + width / 2 - handleSize / 2,
              y: y + height - handleSize / 2,
            },
            {
              name: "edge-left",
              x: x - handleSize / 2,
              y: y + height / 2 - handleSize / 2,
            },
          ];

          for (const handle of handles) {
            if (
              pos.x >= handle.x &&
              pos.x <= handle.x + handleSize &&
              pos.y >= handle.y &&
              pos.y <= handle.y + handleSize
            ) {
              return { element: el, handleType: handle.name };
            }
          }

          return { element: el, handleType: "move" };
        }
      }
      return null;
    },
    [elements],
  );

  const handlePointerDown = useCallback(
    (e) => {
      if (holdTimeout.current) clearTimeout(holdTimeout.current);
      const pos = getPos(e);

      // Handle SELECT tool for element manipulation
      if (settings.tool === TOOLS.SELECT) {
        const selectableAtPoint = getSelectableElementAtPoint(pos);
        if (selectableAtPoint) {
          const { element, handleType } = selectableAtPoint;
          selectedImageId.current = element.timestamp;

          // Allow both move and resize for all elements (including grouped ones)
          draggingHandle.current = handleType;
          dragStartImage.current = { ...element };
          dragStartPos.current = pos;

          // Mark element(s) as selected
          // If element has a groupId, select all elements in that group
          let selectedElements = [];
          setElements((prev) => {
            const updated = prev.map((el) => {
              if (element.groupId && el.groupId === element.groupId) {
                selectedElements.push({ ...el });
                return { ...el, selected: true };
              } else if (el.timestamp === element.timestamp) {
                selectedElements.push({ ...el });
                return { ...el, selected: true };
              } else {
                return { ...el, selected: false };
              }
            });
            // Store original state of all selected elements
            dragStartElements.current = selectedElements;
            return updated;
          });

          isDrawing.current = true;
          return;
        }

        // Clicked on empty space - deselect all
        setElements((prev) => prev.map((el) => ({ ...el, selected: false })));
        return;
      }

      // Check if clicking on an image (legacy for non-SELECT tools)
      const imageAtPoint = getImageAtPoint(pos);
      if (imageAtPoint) {
        const { image, handleType } = imageAtPoint;
        selectedImageId.current = image.timestamp;
        draggingHandle.current = handleType;
        dragStartImage.current = { ...image };
        dragStartPos.current = pos;

        // Mark image as selected
        setElements((prev) =>
          prev.map((el) =>
            el.timestamp === image.timestamp
              ? { ...el, selected: true }
              : { ...el, selected: false },
          ),
        );

        isDrawing.current = true;
        return;
      }

      // Deselect any images when starting to draw
      setElements((prev) =>
        prev.map((el) =>
          el.type === "image" ? { ...el, selected: false } : el,
        ),
      );

      isDrawing.current = true;
      startPos.current = pos;

      const { tool, eraserType } = settings;

      if (tool === TOOLS.PEN || tool === TOOLS.LASER) {
        // If drawing a new laser, remove any fading laser from previous draw
        if (tool === TOOLS.LASER) {
          const withoutFadingLaser = elements.filter(
            (el) => el.type !== "laser",
          );
          if (withoutFadingLaser.length !== elements.length) {
            setElements(withoutFadingLaser);
          }
        }
        currentElement.current = {
          type: tool === TOOLS.LASER ? "laser" : "pen",
          points: [{ ...pos, time: Date.now() }],
          settings: { ...settings },
        };
      } else if (tool === TOOLS.ERASER) {
        if (eraserType === ERASER_TYPES.PRECISION) {
          currentElement.current = {
            type: "eraser_precision",
            points: [pos],
            settings: { ...settings },
          };
        } else {
          isDrawing.current = true;
        }
      } else if (
        [
          TOOLS.RECT,
          TOOLS.CIRCLE,
          TOOLS.TRIANGLE,
          TOOLS.LINE,
          TOOLS.ARROW,
        ].includes(tool)
      ) {
        currentElement.current = {
          type: tool,
          points: [pos],
          settings: { ...settings },
        };
      } else if (tool === TOOLS.TEXT) {
        // Set text input mode instead of using window.prompt
        setTextInput && setTextInput({ pos, settings: { ...settings } });
        isDrawing.current = false;
      } else if (tool === TOOLS.STICKER) {
        const newEl = {
          type: "sticker",
          text: settings.selectedSticker || "😀",
          points: [pos],
          settings: { ...settings },
          timestamp: Date.now(),
        };
        setElements((prev) => [...prev, newEl]);
        onElementAdded?.(newEl);
        isDrawing.current = false;
      }
    },
    [
      settings,
      getPos,
      setElements,
      onElementAdded,
      getImageAtPoint,
      getSelectableElementAtPoint,
    ],
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!isDrawing.current) return;
      const pos = getPos(e);

      // Handle element dragging and resizing (images or shapes)
      if (selectedImageId.current !== null && draggingHandle.current) {
        const element = dragStartImage.current;
        if (!element) return;

        const deltaX = pos.x - dragStartPos.current.x;
        const deltaY = pos.y - dragStartPos.current.y;

        let updated = { ...element };

        // Image-specific handling (uses x, y, width, height)
        if (element.type === "image") {
          if (draggingHandle.current === "move") {
            updated.x = element.x + deltaX;
            updated.y = element.y + deltaY;
          } else if (draggingHandle.current === "corner-0") {
            const newWidth = element.width - deltaX;
            const newHeight = element.height - deltaY;
            if (newWidth > 50 && newHeight > 50) {
              updated.x = element.x + deltaX;
              updated.y = element.y + deltaY;
              updated.width = newWidth;
              updated.height = newHeight;
            }
          } else if (draggingHandle.current === "corner-1") {
            const newWidth = element.width + deltaX;
            const newHeight = element.height - deltaY;
            if (newWidth > 50 && newHeight > 50) {
              updated.y = element.y + deltaY;
              updated.width = newWidth;
              updated.height = newHeight;
            }
          } else if (draggingHandle.current === "corner-2") {
            const newWidth = element.width + deltaX;
            const newHeight = element.height + deltaY;
            if (newWidth > 50 && newHeight > 50) {
              updated.width = newWidth;
              updated.height = newHeight;
            }
          } else if (draggingHandle.current === "corner-3") {
            const newWidth = element.width - deltaX;
            const newHeight = element.height + deltaY;
            if (newWidth > 50 && newHeight > 50) {
              updated.x = element.x + deltaX;
              updated.width = newWidth;
              updated.height = newHeight;
            }
          } else if (draggingHandle.current === "edge-top") {
            const newHeight = element.height - deltaY;
            if (newHeight > 50) {
              updated.y = element.y + deltaY;
              updated.height = newHeight;
            }
          } else if (draggingHandle.current === "edge-right") {
            const newWidth = element.width + deltaX;
            if (newWidth > 50) {
              updated.width = newWidth;
            }
          } else if (draggingHandle.current === "edge-bottom") {
            const newHeight = element.height + deltaY;
            if (newHeight > 50) {
              updated.height = newHeight;
            }
          } else if (draggingHandle.current === "edge-left") {
            const newWidth = element.width - deltaX;
            if (newWidth > 50) {
              updated.x = element.x + deltaX;
              updated.width = newWidth;
            }
          }
        }
        // Shape-specific handling (uses points array)
        else if (element.points && element.points.length > 0) {
          const bounds = getElementBounds(element);
          const minWidth = 30;
          const minHeight = 30;

          if (draggingHandle.current === "move") {
            // Translate all points
            updated.points = element.points.map((p) => ({
              ...p,
              x: p.x + deltaX,
              y: p.y + deltaY,
            }));
          } else {
            // Resize: scale points around center
            const originalBounds = getElementBounds(element);
            const centerX = originalBounds.x + originalBounds.width / 2;
            const centerY = originalBounds.y + originalBounds.height / 2;

            const newBounds = { ...originalBounds };
            if (draggingHandle.current === "corner-0") {
              newBounds.x = Math.min(
                originalBounds.x + deltaX,
                centerX - minWidth / 2,
              );
              newBounds.y = Math.min(
                originalBounds.y + deltaY,
                centerY - minHeight / 2,
              );
              newBounds.width = Math.max(
                minWidth,
                originalBounds.width - deltaX,
              );
              newBounds.height = Math.max(
                minHeight,
                originalBounds.height - deltaY,
              );
            } else if (draggingHandle.current === "corner-1") {
              newBounds.x = Math.max(
                originalBounds.x,
                centerX - minWidth / 2 - deltaX,
              );
              newBounds.y = Math.min(
                originalBounds.y + deltaY,
                centerY - minHeight / 2,
              );
              newBounds.width = Math.max(
                minWidth,
                originalBounds.width + deltaX,
              );
              newBounds.height = Math.max(
                minHeight,
                originalBounds.height - deltaY,
              );
            } else if (draggingHandle.current === "corner-2") {
              newBounds.width = Math.max(
                minWidth,
                originalBounds.width + deltaX,
              );
              newBounds.height = Math.max(
                minHeight,
                originalBounds.height + deltaY,
              );
            } else if (draggingHandle.current === "corner-3") {
              newBounds.x = Math.min(
                originalBounds.x + deltaX,
                centerX - minWidth / 2,
              );
              newBounds.width = Math.max(
                minWidth,
                originalBounds.width - deltaX,
              );
              newBounds.height = Math.max(
                minHeight,
                originalBounds.height + deltaY,
              );
            } else if (draggingHandle.current === "edge-top") {
              newBounds.y = Math.min(
                originalBounds.y + deltaY,
                centerY - minHeight / 2,
              );
              newBounds.height = Math.max(
                minHeight,
                originalBounds.height - deltaY,
              );
            } else if (draggingHandle.current === "edge-right") {
              newBounds.width = Math.max(
                minWidth,
                originalBounds.width + deltaX,
              );
            } else if (draggingHandle.current === "edge-bottom") {
              newBounds.height = Math.max(
                minHeight,
                originalBounds.height + deltaY,
              );
            } else if (draggingHandle.current === "edge-left") {
              newBounds.x = Math.min(
                originalBounds.x + deltaX,
                centerX - minWidth / 2,
              );
              newBounds.width = Math.max(
                minWidth,
                originalBounds.width - deltaX,
              );
            }

            // Scale points based on new bounds vs original bounds
            if (originalBounds.width > 0 && originalBounds.height > 0) {
              const scaleX = newBounds.width / originalBounds.width;
              const scaleY = newBounds.height / originalBounds.height;
              const offsetX = newBounds.x - originalBounds.x;
              const offsetY = newBounds.y - originalBounds.y;

              updated.points = element.points.map((p) => ({
                ...p,
                x: (p.x - originalBounds.x) * scaleX + newBounds.x,
                y: (p.y - originalBounds.y) * scaleY + newBounds.y,
              }));
            }
          }
        }

        // Update element(s) in state
        // If moving and multiple elements are selected (grouped), move all together
        if (
          draggingHandle.current === "move" &&
          dragStartElements.current &&
          dragStartElements.current.length > 0
        ) {
          setElements((prev) =>
            prev.map((el) => {
              // Find this element in the original drag start state
              const originalEl = dragStartElements.current?.find(
                (orig) => orig.timestamp === el.timestamp,
              );
              if (originalEl && originalEl.selected) {
                if (originalEl.points && originalEl.points.length > 0) {
                  // Translate from original position using delta
                  return {
                    ...el,
                    points: originalEl.points.map((p) => ({
                      ...p,
                      x: p.x + deltaX,
                      y: p.y + deltaY,
                    })),
                    selected: true,
                  };
                } else if (originalEl.type === "image") {
                  // Move selected images from original position
                  return {
                    ...el,
                    x: originalEl.x + deltaX,
                    y: originalEl.y + deltaY,
                    selected: true,
                  };
                }
              }
              return el;
            }),
          );
        } else {
          // For resize operations, update clicked element and all grouped elements together
          setElements((prev) => {
            // Calculate scale factors from the clicked element's transformation
            const originalClickedBounds = getElementBounds(element);
            let scaleX = 1;
            let scaleY = 1;

            if (element.type === "image") {
              if (originalClickedBounds.width > 0) {
                scaleX =
                  (updated.width || originalClickedBounds.width) /
                  originalClickedBounds.width;
              }
              if (originalClickedBounds.height > 0) {
                scaleY =
                  (updated.height || originalClickedBounds.height) /
                  originalClickedBounds.height;
              }
            } else if (
              element.points &&
              element.points.length > 0 &&
              updated.points
            ) {
              if (originalClickedBounds.width > 0) {
                const newBoundsWidth =
                  Math.max(...updated.points.map((p) => p.x)) -
                  Math.min(...updated.points.map((p) => p.x));
                scaleX = newBoundsWidth / originalClickedBounds.width;
              }
              if (originalClickedBounds.height > 0) {
                const newBoundsHeight =
                  Math.max(...updated.points.map((p) => p.y)) -
                  Math.min(...updated.points.map((p) => p.y));
                scaleY = newBoundsHeight / originalClickedBounds.height;
              }
            }

            // If resizing a grouped element, get the center of the entire group for uniform scaling
            let groupCenterX =
              originalClickedBounds.x + originalClickedBounds.width / 2;
            let groupCenterY =
              originalClickedBounds.y + originalClickedBounds.height / 2;

            if (
              element.groupId &&
              dragStartElements.current &&
              dragStartElements.current.length > 1
            ) {
              // Calculate center of all grouped elements for uniform scaling
              let minX = Infinity,
                maxX = -Infinity,
                minY = Infinity,
                maxY = -Infinity;
              dragStartElements.current.forEach((el) => {
                const bounds = getElementBounds(el);
                minX = Math.min(minX, bounds.x);
                maxX = Math.max(maxX, bounds.x + bounds.width);
                minY = Math.min(minY, bounds.y);
                maxY = Math.max(maxY, bounds.y + bounds.height);
              });
              groupCenterX = (minX + maxX) / 2;
              groupCenterY = (minY + maxY) / 2;
            }

            return prev.map((el) => {
              // Update the clicked element
              if (el.timestamp === selectedImageId.current) {
                return { ...updated, selected: true };
              }

              // If part of the same group, scale it proportionally from group center
              if (
                element.groupId &&
                el.groupId === element.groupId &&
                el.selected
              ) {
                const originalGroupEl = dragStartElements.current?.find(
                  (orig) => orig.timestamp === el.timestamp,
                );
                if (!originalGroupEl) return el;

                const updated_groupEl = { ...el };

                if (el.type === "image") {
                  updated_groupEl.width = originalGroupEl.width * scaleX;
                  updated_groupEl.height = originalGroupEl.height * scaleY;
                  // Scale position relative to group center
                  updated_groupEl.x =
                    groupCenterX + (originalGroupEl.x - groupCenterX) * scaleX;
                  updated_groupEl.y =
                    groupCenterY + (originalGroupEl.y - groupCenterY) * scaleY;
                } else if (el.points && el.points.length > 0) {
                  // Scale points from group center
                  updated_groupEl.points = originalGroupEl.points.map((p) => ({
                    ...p,
                    x: groupCenterX + (p.x - groupCenterX) * scaleX,
                    y: groupCenterY + (p.y - groupCenterY) * scaleY,
                  }));
                }

                return { ...updated_groupEl, selected: true };
              }

              return el;
            });
          });
        }
        return;
      }

      const { tool, eraserType, strokeWidth } = settings;

      if (tool === TOOLS.ERASER && eraserType === ERASER_TYPES.STROKE) {
        const threshold = strokeWidth * 3;
        const remaining = elements.filter((el) => {
          if (!el || !el.points) return false;
          if (el.type === "eraser_precision") return true;
          return !el.points.some(
            (p) => Math.hypot(p.x - pos.x, p.y - pos.y) < threshold,
          );
        });
        if (remaining.length !== elements.length) {
          setElements(remaining);
        }
        return;
      }

      if (currentElement.current) {
        if (
          ["pen", "eraser_precision", "laser"].includes(
            currentElement.current.type,
          )
        ) {
          handleDrawMove(
            currentElement.current,
            pos,
            settings,
            canvasRef,
            strokeWidth,
          );
        } else {
          handleShapeMove(
            currentElement.current,
            pos,
            startPos,
            settings,
            overlayRef,
          );
        }
      }

      if (holdTimeout.current) clearTimeout(holdTimeout.current);
      if (
        tool === TOOLS.PEN &&
        currentElement.current &&
        currentElement.current.type === "pen"
      ) {
        holdTimeout.current = setTimeout(() => {
          if (
            !isDrawing.current ||
            !currentElement.current ||
            currentElement.current.type !== "pen"
          )
            return;
          const shape = recognizeShape(currentElement.current.points);
          if (shape) {
            currentElement.current.type = shape.type;
            currentElement.current.points = [
              { x: shape.sx, y: shape.sy },
              { x: shape.ex, y: shape.ey },
            ];
            startPos.current = { x: shape.sx, y: shape.sy };

            const ctx = canvasRef.current.getContext("2d");
            render(ctx, elements, currentElement.current);

            updateShapeOverlay(
              overlayRef,
              shape.type,
              shape.sx,
              shape.sy,
              shape.ex,
              shape.ey,
              settings,
            );
          }
        }, 500);
      }
    },
    [
      getPos,
      elements,
      settings,
      canvasRef,
      overlayRef,
      render,
      setElements,
      getElementBounds,
    ],
  );

  const handlePointerUp = useCallback(
    (e) => {
      if (holdTimeout.current) clearTimeout(holdTimeout.current);
      // Cancel any pending laser animation RAF on release
      if (rafId.current !== null) {
        cancelAnimationFrame(rafId.current);
        rafId.current = null;
      }

      // Handle element drag/resize completion (emit update to other users)
      if (selectedImageId.current !== null && draggingHandle.current) {
        // Emit updates for all selected elements (in case of group move)
        const selectedElements = elements.filter((el) => el.selected);
        if (selectedElements.length > 0 && emit && roomId) {
          selectedElements.forEach((element) => {
            if (element.type === "image") {
              emit("draw:image-update", { roomId, image: element });
            } else {
              emit("draw:stroke", { roomId, stroke: element });
            }
          });
        }
        selectedImageId.current = null;
        draggingHandle.current = null;
        dragStartImage.current = null;
        dragStartElements.current = null;
      }

      if (!isDrawing.current) return;
      isDrawing.current = false;

      if (currentElement.current) {
        const element = { ...currentElement.current, timestamp: Date.now() };
        if (
          ["rect", "circle", "triangle", "line", "arrow"].includes(element.type)
        ) {
          if (element.points.length === 1) {
            const pos = getPos(e);
            element.points = [...element.points, pos];
          }
          const overlay = overlayRef.current;
          if (overlay) {
            const octx = overlay.getContext("2d");
            octx.setTransform(1, 0, 0, 1, 0, 0);
            octx.clearRect(0, 0, overlay.width, overlay.height);
            octx.scale(
              window.devicePixelRatio || 1,
              window.devicePixelRatio || 1,
            );
          }
        }
        setElements((prev) => [...prev, element]);
        setRedoStack([]);
        onElementAdded?.(element);
        currentElement.current = null;
      }
    },
    [
      getPos,
      rafId,
      overlayRef,
      setElements,
      setRedoStack,
      onElementAdded,
      elements,
      emit,
      roomId,
    ],
  );

  return {
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    isDrawing,
    currentElement,
  };
}

/**
 * Handles drawing brush/eraser move physics.
 */
function handleDrawMove(currentElement, pos, settings, canvasRef, strokeWidth) {
  if (currentElement.type === "laser") {
    currentElement.points.push({ ...pos, time: Date.now() });
  } else {
    currentElement.points.push(pos);
  }

  const ctx = canvasRef.current.getContext("2d");
  ctx.save();

  if (currentElement.type === "eraser_precision") {
    ctx.globalCompositeOperation = "destination-out";
    ctx.lineWidth = strokeWidth * 4;
  } else if (currentElement.type === "laser") {
    ctx.lineJoin = "round";
    ctx.lineCap = "butt";
    ctx.shadowBlur = 8;
    ctx.shadowColor = "#ff0033";
    ctx.strokeStyle = "#ff1111";
    ctx.lineWidth = 2.5;
  } else {
    applyPenStyle(
      ctx,
      settings.penStyle,
      settings.strokeWidth,
      settings.strokeColor,
      settings.opacity,
    );
  }

  const last = currentElement.points[currentElement.points.length - 2];
  if (last) {
    ctx.beginPath();
    if (currentElement.type === "laser" && currentElement.points.length > 2) {
      const p0 = currentElement.points[currentElement.points.length - 3];
      const p1 = last;
      const p2 = pos;
      const midX = (p1.x + p2.x) / 2;
      const midY = (p1.y + p2.y) / 2;
      const startX = (p0.x + p1.x) / 2;
      const startY = (p0.y + p1.y) / 2;
      ctx.moveTo(startX, startY);
      ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
    } else {
      ctx.moveTo(last.x, last.y);
      ctx.lineTo(pos.x, pos.y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Handles shape movement and overlay update.
 */
function handleShapeMove(currentElement, pos, startPos, settings, overlayRef) {
  if (currentElement.points.length === 1) {
    currentElement.points.push(pos);
  } else {
    currentElement.points[1] = pos;
  }

  updateShapeOverlay(
    overlayRef,
    currentElement.type,
    startPos.current.x,
    startPos.current.y,
    pos.x,
    pos.y,
    settings,
  );
}

/**
 * Updates the overlay canvas with shape preview.
 */
function updateShapeOverlay(overlayRef, type, sx, sy, ex, ey, settings) {
  const overlay = overlayRef.current;
  if (!overlay) return;

  const octx = overlay.getContext("2d");
  const dpr = window.devicePixelRatio || 1;
  octx.setTransform(1, 0, 0, 1, 0, 0);
  octx.clearRect(0, 0, overlay.width, overlay.height);
  octx.scale(dpr, dpr);
  octx.save();
  applyPenStyle(
    octx,
    settings.penStyle,
    settings.strokeWidth,
    settings.strokeColor,
    settings.opacity,
  );
  octx.beginPath();
  drawShape(octx, type, sx, sy, ex, ey, settings);
  octx.stroke();
  if (settings.fillColor && settings.fillColor !== "transparent") {
    octx.fillStyle = settings.fillColor;
    octx.fill();
  }
  octx.restore();
}
