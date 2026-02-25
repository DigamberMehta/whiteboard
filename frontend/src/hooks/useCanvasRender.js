import { useCallback, useRef } from "react";
import { applyPenStyle, drawShape } from "../utils/canvasUtils";

/**
 * Hook for canvas rendering logic.
 * Handles rendering elements with laser fade animation and RAF management.
 */
export function useCanvasRender(canvasRef) {
  const rafId = useRef(null);
  const imageCache = useRef(new Map()); // Cache loaded images by dataUrl
  // Store latest render args so img.onload can re-render with fresh state
  const latestRenderArgsRef = useRef(null);

  const render = useCallback((ctx, elementsList, currentElement = null) => {
    // Keep latest args so image onload callbacks can trigger re-render
    latestRenderArgsRef.current = { elementsList, currentElement };

    const dpr = window.devicePixelRatio || 1;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.scale(dpr, dpr);

    elementsList.forEach((el) => {
      if (!el) return;
      ctx.save();

      if (el.type === "eraser_precision") {
        ctx.globalCompositeOperation = "destination-out";
        ctx.strokeStyle = "#000";
        ctx.lineWidth = el.settings?.strokeWidth * 4 || 10;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.globalAlpha = 1;
      } else if (el.type === "sticker") {
        ctx.globalAlpha = 1;
        ctx.font = `${el.settings?.fontSize * 2 || 40}px serif`;
        ctx.textBaseline = "middle";
        ctx.textAlign = "center";
        ctx.fillStyle = el.settings?.strokeColor || "#000";
      } else if (el.type === "text") {
        ctx.globalAlpha = el.settings?.opacity || 1;
        ctx.fillStyle = el.settings?.strokeColor || "#000";
        ctx.font = `${el.settings?.fontSize || 18}px ${el.settings?.fontFamily || "Inter"}`;
        ctx.textBaseline = "top";
      } else if (el.type === "laser") {
        ctx.lineJoin = "round";
        ctx.lineCap = "butt";
        ctx.shadowBlur = 8;
        ctx.shadowColor = "#ff0033";
        ctx.strokeStyle = "#ff1111";
        ctx.lineWidth = 2.5;
      } else if (el.settings) {
        ctx.globalCompositeOperation = "source-over";
        applyPenStyle(
          ctx,
          el.settings.penStyle,
          el.settings.strokeWidth,
          el.settings.strokeColor,
          el.settings.opacity,
        );
      }

      const type = el.type;
      if (
        [
          "pen",
          "line",
          "arrow",
          "rect",
          "circle",
          "triangle",
          "eraser_precision",
        ].includes(type)
      ) {
        ctx.beginPath();
        if (el.points && el.points.length > 0) {
          if (type === "pen" || type === "eraser_precision") {
            ctx.moveTo(el.points[0].x, el.points[0].y);
            el.points.forEach((p) => ctx.lineTo(p.x, p.y));
          } else if (
            ["rect", "circle", "triangle", "line", "arrow"].includes(type)
          ) {
            const start = el.points[0];
            const end = el.points[el.points.length - 1];
            drawShape(ctx, type, start.x, start.y, end.x, end.y, el.settings);
          }
          ctx.stroke();

          if (
            el.settings?.fillColor &&
            el.settings.fillColor !== "transparent" &&
            ["rect", "circle", "triangle"].includes(type)
          ) {
            ctx.fillStyle = el.settings.fillColor;
            ctx.fill();
          }
        }
      } else if (type === "laser") {
        renderLaserFade(ctx, el);
      } else if (type === "sticker") {
        ctx.fillText(el.text || "😀", el.points[0].x, el.points[0].y);
      } else if (type === "text") {
        ctx.fillText(el.text || "", el.points[0].x, el.points[0].y);
      } else if (type === "image") {
        renderImage(ctx, el, imageCache.current, () => {
          // When image finishes loading, re-render the canvas
          if (canvasRef.current) {
            const args = latestRenderArgsRef.current;
            const freshCtx = canvasRef.current.getContext("2d");
            render(
              freshCtx,
              args?.elementsList ?? elementsList,
              args?.currentElement ?? currentElement,
            );
          }
        });
      }

      ctx.restore();
    });

    // ─── Render selection handles if any element is selected ──────────────
    elementsList.forEach((el) => {
      if (el?.selected) {
        renderElementSelection(ctx, el);
      }
    });

    // Check for active laser and schedule RAF if needed
    checkAndScheduleLaserAnimation(
      elementsList,
      currentElement,
      ctx,
      rafId,
      render,
    );
  }, []);

  return { render, rafId };
}

/**
 * Renders laser with fading effect based on point age.
 * Only renders points that are within the 2-second fade window.
 */
function renderLaserFade(ctx, el) {
  const now = Date.now();
  if (!el.points || el.points.length <= 1) return;

  let pointsRendered = 0;
  for (let i = 1; i < el.points.length; i++) {
    const p2 = el.points[i];
    const age = now - (p2.time || now);

    // Skip points that have fully faded
    if (age > 2000) continue;

    pointsRendered++;
    const p0 = el.points[i - 2 < 0 ? 0 : i - 2];
    const p1 = el.points[i - 1];

    const midX = (p1.x + p2.x) / 2;
    const midY = (p1.y + p2.y) / 2;
    const startX = (p0.x + p1.x) / 2;
    const startY = (p0.y + p1.y) / 2;

    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.quadraticCurveTo(p1.x, p1.y, midX, midY);
    ctx.globalAlpha = Math.max(0, 1 - age / 2000);
    ctx.stroke();
  }

  // Reset globalAlpha after laser rendering
  ctx.globalAlpha = 1;
}

/**
 * Checks if there are active fading lasers and schedules RAF animation.
 * Fading lasers continue to animate even while drawing a new laser.
 * Prevents concurrent RAF loops by canceling previous RAF before scheduling new one.
 */
function checkAndScheduleLaserAnimation(
  elementsList,
  currentElement,
  ctx,
  rafId,
  render,
) {
  let hasActiveFadingLaser = false;

  // Check for fading lasers in committed elements
  for (const el of elementsList) {
    if (el.type === "laser" && el.points) {
      const now = Date.now();
      const lastPoint = el.points[el.points.length - 1];
      if (now - (lastPoint.time || now) < 2000) {
        hasActiveFadingLaser = true;
        break;
      }
    }
  }

  if (hasActiveFadingLaser) {
    // Cancel any pending RAF to prevent concurrent loops
    if (rafId.current !== null) {
      cancelAnimationFrame(rafId.current);
    }
    rafId.current = requestAnimationFrame(() => {
      if (!ctx.canvas) return;
      // Always render only committed elements for fading animation
      // Don't include in-progress laser to avoid overlapping repaints
      render(ctx, elementsList, null);
    });
  }
}

/**
 * Renders an image element on the canvas.
 * Uses a cache to avoid re-loading images on every render.
 * Tracks pending images to trigger re-renders when they load.
 */
function renderImage(ctx, el, imageCache, onImageLoaded) {
  if (!el.dataUrl) return;

  let cachedImg = imageCache.get(el.dataUrl);

  if (cachedImg && cachedImg.loaded) {
    // Already cached — draw immediately
    drawImageOnCanvas(ctx, cachedImg.img, el);
  } else if (!cachedImg) {
    // First time seeing this image — start loading
    const img = new Image();
    cachedImg = { img, loaded: false, callbacks: [onImageLoaded] };
    imageCache.set(el.dataUrl, cachedImg);

    img.onload = () => {
      cachedImg.loaded = true;
      // Fire all queued callbacks to re-render
      cachedImg.callbacks.forEach((cb) => cb?.());
      cachedImg.callbacks = [];
    };

    img.onerror = () => {
      console.warn("Failed to load image");
      imageCache.delete(el.dataUrl);
    };

    img.src = el.dataUrl;
  } else if (!cachedImg.loaded) {
    // Already loading — queue the callback
    cachedImg.callbacks = cachedImg.callbacks || [];
    cachedImg.callbacks.push(onImageLoaded);
  }
}

/**
 * Helper function to draw a cached image on the canvas.
 */
function drawImageOnCanvas(ctx, img, el) {
  ctx.drawImage(
    img,
    el.x || 0,
    el.y || 0,
    el.width || img.width,
    el.height || img.height,
  );

  // Draw selection box and handles if selected
  if (el.selected) {
    const x = el.x || 0;
    const y = el.y || 0;
    const w = el.width || img.width;
    const h = el.height || img.height;
    const handleSize = 8;

    ctx.save();
    ctx.strokeStyle = "#1c4ed8";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);

    // Draw resize handles at corners and edges
    const handles = [
      [x, y], // top-left
      [x + w / 2, y], // top-center
      [x + w, y], // top-right
      [x + w, y + h / 2], // right-center
      [x + w, y + h], // bottom-right
      [x + w / 2, y + h], // bottom-center
      [x, y + h], // bottom-left
      [x, y + h / 2], // left-center
    ];

    handles.forEach((handle) => {
      ctx.fillStyle = "#1c4ed8";
      ctx.fillRect(
        handle[0] - handleSize / 2,
        handle[1] - handleSize / 2,
        handleSize,
        handleSize,
      );
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 1;
      ctx.strokeRect(
        handle[0] - handleSize / 2,
        handle[1] - handleSize / 2,
        handleSize,
        handleSize,
      );
    });

    ctx.restore();
  }
}

/**
 * Renders selection outline and resize handles for any selected element.
 * Works for all element types (shapes, text, stickers, pen strokes).
 */
function renderElementSelection(ctx, el) {
  if (!el) return;

  // Get element bounds
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  if (
    el.type === "pen" ||
    el.type === "eraser_precision" ||
    el.type === "laser"
  ) {
    el.points?.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    });
  } else if (
    ["rect", "circle", "triangle", "line", "arrow", "text"].includes(el.type)
  ) {
    const p0 = el.points?.[0];
    const p1 = el.points?.[1] || el.points?.[0];
    if (p0 && p1) {
      minX = Math.min(p0.x, p1.x);
      maxX = Math.max(p0.x, p1.x);
      minY = Math.min(p0.y, p1.y);
      maxY = Math.max(p0.y, p1.y);
    }
  } else if (el.type === "sticker") {
    const p = el.points?.[0];
    if (p) {
      const size = el.settings?.fontSize || 24;
      minX = p.x - size / 2;
      minY = p.y - size / 2;
      maxX = p.x + size / 2;
      maxY = p.y + size / 2;
    }
  }

  if (minX === Infinity) return; // No valid bounds

  const width = maxX - minX || 1;
  const height = maxY - minY || 1;
  const handleSize = 8;

  ctx.save();

  // Draw dashed border
  ctx.strokeStyle = "#1c4ed8";
  ctx.lineWidth = 2;
  ctx.setLineDash([4, 4]);
  ctx.strokeRect(minX, minY, width, height);
  ctx.setLineDash([]);

  // Draw resize handles at 8 positions
  const handles = [
    [minX, minY], // top-left
    [minX + width / 2, minY], // top-center
    [minX + width, minY], // top-right
    [minX + width, minY + height / 2], // right-center
    [minX + width, minY + height], // bottom-right
    [minX + width / 2, minY + height], // bottom-center
    [minX, minY + height], // bottom-left
    [minX, minY + height / 2], // left-center
  ];

  handles.forEach((handle) => {
    ctx.fillStyle = "#1c4ed8";
    ctx.fillRect(
      handle[0] - handleSize / 2,
      handle[1] - handleSize / 2,
      handleSize,
      handleSize,
    );
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1;
    ctx.strokeRect(
      handle[0] - handleSize / 2,
      handle[1] - handleSize / 2,
      handleSize,
      handleSize,
    );
  });

  ctx.restore();
}
