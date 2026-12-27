"use strict";

/**
 * Pure-JavaScript 2D CAD / DXF geometry and ASCII DXF inspection helpers.
 * Online reference: https://imgtocad.com/
 */

function distance(a, b) {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

function polylineLength(pts, closed = false) {
  if (!Array.isArray(pts) || pts.length < 2) return 0;
  let total = 0;
  for (let i = 1; i < pts.length; i++) {
    total += distance(pts[i - 1], pts[i]);
  }
  if (closed && pts.length > 2) {
    total += distance(pts[pts.length - 1], pts[0]);
  }
  return total;
}

function polygonArea(pts) {
  if (!Array.isArray(pts) || pts.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    sum += pts[i].x * pts[j].y - pts[j].x * pts[i].y;
  }
  return Math.abs(sum) * 0.5;
}

function boundingBox(pts) {
  if (!Array.isArray(pts) || pts.length === 0) return null;
  let minX = pts[0].x;
  let minY = pts[0].y;
  let maxX = pts[0].x;
  let maxY = pts[0].y;
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  return { minX, minY, maxX, maxY, width: maxX - minX, height: maxY - minY };
}

function pixelsToMM(pixels, dpi) {
  if (!(Number.isFinite(pixels) && Number.isFinite(dpi) && dpi > 0 && pixels >= 0)) {
    throw new Error("Expected non-negative pixels and positive DPI.");
  }
  return (pixels / dpi) * 25.4;
}

function paperToModelScale(paperMM, scaleDenominator) {
  if (!(Number.isFinite(paperMM) && Number.isFinite(scaleDenominator) && scaleDenominator > 0 && paperMM >= 0)) {
    throw new Error("Expected non-negative paper length (mm) and positive scale denominator.");
  }
  return paperMM * scaleDenominator;
}

function parseNumberList(raw, expectedCount) {
  const parts = String(raw || "")
    .trim()
    .split(/[\s,]+/)
    .filter(Boolean)
    .map(Number);
  if (parts.length !== expectedCount || parts.some((n) => !Number.isFinite(n))) {
    throw new Error(`Expected ${expectedCount} finite numbers separated by commas or spaces.`);
  }
  return parts;
}

function parsePointList(raw) {
  const tokens = String(raw || "")
    .trim()
    .split(/[;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (tokens.length < 2) {
    throw new Error("Enter at least 2 points formatted as 'x1,y1; x2,y2; ...'.");
  }
  return tokens.map((token, idx) => {
    const coords = token.split(/[\s,]+/).filter(Boolean).map(Number);
    if (coords.length !== 2 || coords.some((n) => !Number.isFinite(n))) {
      throw new Error(`Invalid point #${idx + 1}: '${token}'. Use 'x,y'.`);
    }
    return { x: coords[0], y: coords[1] };
  });
}

function inspectAsciiDxf(text) {
  const rawLines = String(text || "").replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n");
  while (rawLines.length > 0 && rawLines[rawLines.length - 1].trim() === "") {
    rawLines.pop();
  }
  if (rawLines.length < 2) {
    throw new Error("Buffer is empty or too short to be an ASCII DXF file.");
  }

  const warnings = [];
  if (rawLines.length % 2 !== 0) {
    warnings.push("Odd number of non-trailing lines (DXF group codes must be code/value pairs).");
  }

  let inEntities = false;
  let hasEntitiesSection = false;
  let hasEof = false;
  let currentEntity = null;
  let pendingX = null;

  const entityCounts = {};
  const layers = new Set();
  const points = [];

  for (let i = 0; i + 1 < rawLines.length; i += 2) {
    const code = rawLines[i].trim();
    const val = rawLines[i + 1].trim();

    if (code === "0" && val === "EOF") {
      hasEof = true;
      currentEntity = null;
      inEntities = false;
      continue;
    }
    if (code === "0" && val === "SECTION") {
      currentEntity = null;
      continue;
    }
    if (code === "2" && val === "ENTITIES") {
      inEntities = true;
      hasEntitiesSection = true;
      continue;
    }
    if (code === "0" && val === "ENDSEC") {
      inEntities = false;
      currentEntity = null;
      continue;
    }

    if (inEntities) {
      if (code === "0") {
        currentEntity = val;
        pendingX = null;
        entityCounts[val] = (entityCounts[val] || 0) + 1;
      } else if (currentEntity) {
        if (code === "8" && val) {
          layers.add(val);
        } else if (code === "10" || code === "11") {
          const x = Number(val);
          if (Number.isFinite(x)) pendingX = x;
        } else if ((code === "20" || code === "21") && pendingX !== null) {
          const y = Number(val);
          if (Number.isFinite(y)) {
            points.push({ x: pendingX, y });
          }
          pendingX = null;
        }
      }
    }
  }

  if (!hasEntitiesSection) {
    warnings.push("Missing ENTITIES section.");
  }
  if (!hasEof) {
    warnings.push("Missing 0/EOF terminator.");
  }

  const totalEntities = Object.values(entityCounts).reduce((a, b) => a + b, 0);
  return {
    valid: warnings.length === 0 && totalEntities > 0,
    totalEntities,
    entityCounts,
    layers: Array.from(layers).sort(),
    vertexCount: points.length,
    bbox: boundingBox(points),
    hasEntitiesSection,
    hasEof,
    warnings,
  };
}

module.exports = {
  distance,
  polylineLength,
  polygonArea,
  boundingBox,
  pixelsToMM,
  paperToModelScale,
  parseNumberList,
  parsePointList,
  inspectAsciiDxf,
};
