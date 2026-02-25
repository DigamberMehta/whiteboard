import { PEN_STYLES } from "../constants/tools";

/**
 * Applies pen-style specific canvas settings before drawing.
 */
export function applyPenStyle(
  ctx,
  penStyle,
  strokeWidth,
  strokeColor,
  opacity,
) {
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = strokeWidth;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.setLineDash([]);

  switch (penStyle) {
    case PEN_STYLES.MARKER:
      ctx.lineCap = "square";
      ctx.globalAlpha = opacity * 0.8;
      break;
    case PEN_STYLES.HIGHLIGHTER:
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = strokeWidth * 4;
      ctx.lineCap = "square";
      break;
    case PEN_STYLES.CALLIGRAPHY:
      ctx.lineWidth = strokeWidth * 1.5;
      ctx.lineJoin = "bevel";
      ctx.lineCap = "butt";
      break;
    case PEN_STYLES.DASHED:
      ctx.setLineDash([strokeWidth * 3, strokeWidth * 2]);
      break;
    case PEN_STYLES.DOTTED:
      ctx.setLineDash([1, strokeWidth * 3]);
      break;
    default:
      break;
  }
}

/**
 * Recognizes a drawn shape from freehand points.
 * Returns { type, sx, sy, ex, ey } or null.
 */
export function recognizeShape(points) {
  if (points.length < 15) return null;
  const first = points[0];
  const last = points[points.length - 1];
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  points.forEach((p) => {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  });

  let width = maxX - minX;
  let height = maxY - minY;
  const diag = Math.hypot(width, height);
  if (diag < 20) return null;

  const isClosed = Math.hypot(last.x - first.x, last.y - first.y) < diag * 0.35;

  if (!isClosed) {
    let dx = last.x - first.x;
    let dy = last.y - first.y;
    const angle = Math.abs(Math.atan2(dy, dx));
    if (angle < 0.15 || Math.abs(angle - Math.PI) < 0.15) {
      last.y = first.y;
    } else if (Math.abs(angle - Math.PI / 2) < 0.15) {
      last.x = first.x;
    }

    return { type: "line", sx: first.x, sy: first.y, ex: last.x, ey: last.y };
  } else {
    const size = Math.max(width, height);
    if (Math.abs(width - height) < size * 0.25) {
      const cx = minX + width / 2;
      const cy = minY + height / 2;
      width = size;
      height = size;
      minX = cx - size / 2;
      maxX = cx + size / 2;
      minY = cy - size / 2;
      maxY = cy + size / 2;
    }

    const cx = minX + width / 2;
    const cy = minY + height / 2;

    let circleError = 0;
    let rectError = 0;

    points.forEach((p) => {
      const dx = width === 0 ? 0 : (p.x - cx) / (width / 2);
      const dy = height === 0 ? 0 : (p.y - cy) / (height / 2);
      const rOuter = Math.sqrt(dx * dx + dy * dy);
      circleError += Math.abs(rOuter - 1);

      const rInf = Math.max(Math.abs(dx), Math.abs(dy));
      rectError += Math.abs(rInf - 1);
    });

    circleError /= points.length;
    rectError /= points.length;

    let upperHalf = 0,
      lowerHalf = 0,
      leftHalf = 0,
      rightHalf = 0;
    points.forEach((p) => {
      if (p.y < cy) upperHalf++;
      else lowerHalf++;
      if (p.x < cx) leftHalf++;
      else rightHalf++;
    });
    const yRatio =
      Math.min(upperHalf, lowerHalf) / Math.max(upperHalf, lowerHalf);
    const xRatio =
      Math.min(leftHalf, rightHalf) / Math.max(leftHalf, rightHalf);

    if (yRatio < 0.4 || xRatio < 0.4) {
      return { type: "triangle", sx: minX, sy: minY, ex: maxX, ey: maxY };
    }

    if (circleError < rectError && circleError < 0.25) {
      return { type: "circle", sx: minX, sy: minY, ex: maxX, ey: maxY };
    }

    return { type: "rect", sx: minX, sy: minY, ex: maxX, ey: maxY };
  }
}

/**
 * Draws a shape (rect, circle, triangle, line, arrow) on canvas context.
 */
export function drawShape(ctx, type, sx, sy, ex, ey, elSettings) {
  switch (type) {
    case "rect":
      ctx.rect(sx, sy, ex - sx, ey - sy);
      break;
    case "circle": {
      const rx = Math.abs(ex - sx) / 2;
      const ry = Math.abs(ey - sy) / 2;
      ctx.ellipse(
        sx + (ex - sx) / 2,
        sy + (ey - sy) / 2,
        rx,
        ry,
        0,
        0,
        Math.PI * 2,
      );
      break;
    }
    case "triangle": {
      ctx.moveTo((sx + ex) / 2, sy);
      ctx.lineTo(ex, ey);
      ctx.lineTo(sx, ey);
      ctx.closePath();
      break;
    }
    case "line":
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      break;
    case "arrow": {
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      const angle = Math.atan2(ey - sy, ex - sx);
      const hl = Math.max(12, elSettings.strokeWidth * 3);
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - hl * Math.cos(angle - Math.PI / 6),
        ey - hl * Math.sin(angle - Math.PI / 6),
      );
      ctx.moveTo(ex, ey);
      ctx.lineTo(
        ex - hl * Math.cos(angle + Math.PI / 6),
        ey - hl * Math.sin(angle + Math.PI / 6),
      );
      break;
    }
  }
}

/**
 * Calculates the bounding box for any drawable element.
 * Returns { x, y, width, height } for the element's bounds.
 */
export function getElementBounds(el) {
  if (!el || !el.points || el.points.length === 0) {
    return { x: 0, y: 0, width: 0, height: 0 };
  }

  const points = el.points;
  let minX = Infinity,
    minY = Infinity,
    maxX = -Infinity,
    maxY = -Infinity;

  if (
    el.type === "pen" ||
    el.type === "eraser_precision" ||
    el.type === "laser"
  ) {
    // Bounds of all pen points
    points.forEach((p) => {
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x > maxX) maxX = p.x;
      if (p.y > maxY) maxY = p.y;
    });
  } else if (
    ["rect", "circle", "triangle", "line", "arrow", "text"].includes(el.type)
  ) {
    // First two points define the bounds
    const p0 = points[0];
    const p1 = points[1] || points[0];
    minX = Math.min(p0.x, p1.x);
    maxX = Math.max(p0.x, p1.x);
    minY = Math.min(p0.y, p1.y);
    maxY = Math.max(p0.y, p1.y);
  } else if (el.type === "sticker") {
    // Stickers are point-based
    const p = points[0];
    const size = el.settings?.fontSize || 24;
    minX = p.x - size / 2;
    minY = p.y - size / 2;
    maxX = p.x + size / 2;
    maxY = p.y + size / 2;
  }

  const width = maxX - minX || 1;
  const height = maxY - minY || 1;

  return { x: minX, y: minY, width, height };
}

/**
 * Detects if a point is inside or near a drawable element.
 * Tolerance is used for line-like shapes (pen, line, arrow).
 * Returns true if the point should select the element.
 */
export function isPointInElement(point, el, tolerance = 8) {
  if (!el || !el.points || el.points.length === 0) return false;

  const { x, y } = point;
  const { x: bx, y: by, width, height } = getElementBounds(el);

  if (
    el.type === "pen" ||
    el.type === "eraser_precision" ||
    el.type === "laser"
  ) {
    // For pen strokes, check distance to any point
    for (const p of el.points) {
      const dist = Math.hypot(p.x - x, p.y - y);
      if (dist <= tolerance + (el.settings?.strokeWidth || 2)) {
        return true;
      }
    }
    return false;
  }

  if (el.type === "rect") {
    // Inside or near the rectangle
    return (
      x >= bx - tolerance &&
      x <= bx + width + tolerance &&
      y >= by - tolerance &&
      y <= by + height + tolerance
    );
  }

  if (el.type === "circle") {
    // Inside or near the ellipse
    const cx = bx + width / 2;
    const cy = by + height / 2;
    const rx = width / 2 + tolerance;
    const ry = height / 2 + tolerance;
    const dx = (x - cx) / rx;
    const dy = (y - cy) / ry;
    return dx * dx + dy * dy <= 1;
  }

  if (el.type === "triangle") {
    // Check if point is in triangle (using barycentric coordinates)
    const p0 = { x: (bx + bx + width) / 2, y: by }; // top
    const p1 = { x: bx + width, y: by + height }; // bottom-right
    const p2 = { x: bx, y: by + height }; // bottom-left
    return isPointInTriangle(point, p0, p1, p2, tolerance);
  }

  if (el.type === "line" || el.type === "arrow") {
    // Distance to line segment
    const p0 = el.points[0];
    const p1 = el.points[1] || el.points[0];
    return distanceToLineSegment(point, p0, p1) <= tolerance;
  }

  if (el.type === "text" || el.type === "sticker") {
    // Simple point-based hit
    return (
      x >= bx - tolerance &&
      x <= bx + width + tolerance &&
      y >= by - tolerance &&
      y <= by + height + tolerance
    );
  }

  return false;
}

/**
 * Check if a point is inside a triangle using barycentric coordinates.
 */
function isPointInTriangle(pt, v1, v2, v3, tolerance) {
  const sign = (p1, p2, p3) => {
    return (p1.x - p3.x) * (p2.y - p3.y) - (p2.x - p3.x) * (p1.y - p3.y);
  };

  const d1 = sign(pt, v1, v2);
  const d2 = sign(pt, v2, v3);
  const d3 = sign(pt, v3, v1);

  const hasNeg = d1 < -tolerance || d2 < -tolerance || d3 < -tolerance;
  const hasPos = d1 > tolerance || d2 > tolerance || d3 > tolerance;

  return !(hasNeg && hasPos);
}

/**
 * Calculates distance from a point to a line segment.
 */
export function distanceToLineSegment(point, lineStart, lineEnd) {
  const x = point.x,
    y = point.y;
  const x1 = lineStart.x,
    y1 = lineStart.y;
  const x2 = lineEnd.x,
    y2 = lineEnd.y;

  const A = x - x1;
  const B = y - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const lenSq = C * C + D * D;
  let param = -1;

  if (lenSq !== 0) param = dot / lenSq;

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = x - xx;
  const dy = y - yy;
  return Math.sqrt(dx * dx + dy * dy);
}
