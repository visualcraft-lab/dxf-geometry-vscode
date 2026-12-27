"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  distance,
  polylineLength,
  polygonArea,
  boundingBox,
  pixelsToMM,
  paperToModelScale,
  parseNumberList,
  parsePointList,
  inspectAsciiDxf,
} = require("../lib/dxf-geometry");

test("distance and polylineLength compute open and closed lengths", () => {
  assert.equal(distance({ x: 0, y: 0 }, { x: 3, y: 4 }), 5);
  const rect = [
    { x: 0, y: 0 },
    { x: 5000, y: 0 },
    { x: 5000, y: 4000 },
    { x: 0, y: 4000 },
  ];
  assert.equal(polylineLength(rect, false), 14000);
  assert.equal(polylineLength(rect, true), 18000);
});

test("polygonArea and boundingBox compute exact dimensions", () => {
  const rect = [
    { x: 10, y: 20 },
    { x: 110, y: 20 },
    { x: 110, y: 70 },
    { x: 10, y: 70 },
  ];
  assert.equal(polygonArea(rect), 5000);
  assert.deepEqual(boundingBox(rect), {
    minX: 10,
    minY: 20,
    maxX: 110,
    maxY: 70,
    width: 100,
    height: 50,
  });
});

test("pixelsToMM and paperToModelScale validate and convert", () => {
  assert.ok(Math.abs(pixelsToMM(300, 300) - 25.4) < 1e-9);
  assert.ok(Math.abs(paperToModelScale(25.4, 100) - 2540) < 1e-9);
  assert.throws(() => pixelsToMM(300, 0));
  assert.throws(() => paperToModelScale(-5, 100));
});

test("parseNumberList and parsePointList parse valid inputs and reject bad inputs", () => {
  assert.deepEqual(parseNumberList("300, 300", 2), [300, 300]);
  assert.throws(() => parseNumberList("300, bad", 2));
  assert.deepEqual(parsePointList("0,0; 10,0; 10,5"), [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 5 },
  ]);
  assert.throws(() => parsePointList("0,0"));
});

test("inspectAsciiDxf parses valid ENTITIES section and computes bbox", () => {
  const dxf = [
    "0", "SECTION", "2", "ENTITIES",
    "0", "LWPOLYLINE", "8", "WALLS", "90", "3", "70", "1",
    "10", "0.0", "20", "0.0",
    "10", "100.0", "20", "0.0",
    "10", "100.0", "20", "50.0",
    "0", "ENDSEC", "0", "EOF",
  ].join("\n");
  const report = inspectAsciiDxf(dxf);
  assert.equal(report.valid, true);
  assert.equal(report.totalEntities, 1);
  assert.deepEqual(report.layers, ["WALLS"]);
  assert.equal(report.vertexCount, 3);
  assert.equal(report.bbox.width, 100);
  assert.equal(report.bbox.height, 50);
  assert.deepEqual(report.warnings, []);
});

test("inspectAsciiDxf flags missing EOF and ENTITIES warnings", () => {
  const broken = ["0", "SECTION", "2", "HEADER", "0", "ENDSEC"].join("\n");
  const report = inspectAsciiDxf(broken);
  assert.equal(report.valid, false);
  assert.equal(report.hasEntitiesSection, false);
  assert.equal(report.hasEof, false);
  assert.ok(report.warnings.length >= 2);
});
