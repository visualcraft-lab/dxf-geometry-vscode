"use strict";

const vscode = require("vscode");
const {
  polylineLength,
  polygonArea,
  boundingBox,
  pixelsToMM,
  paperToModelScale,
  parseNumberList,
  parsePointList,
  inspectAsciiDxf,
} = require("./lib/dxf-geometry");

async function showResultWithCopy(summary) {
  const action = await vscode.window.showInformationMessage(summary, "Copy Result");
  if (action === "Copy Result") {
    await vscode.env.clipboard.writeText(summary);
  }
}

function activate(context) {
  const dpiCmd = vscode.commands.registerCommand("dxfGeometry.pixelsToMM", async () => {
    const raw = await vscode.window.showInputBox({
      prompt: "Enter pixels, dpi (e.g. 300, 300)",
      placeHolder: "300, 300",
    });
    if (!raw) return;
    try {
      const [pixels, dpi] = parseNumberList(raw, 2);
      const mm = pixelsToMM(pixels, dpi);
      await showResultWithCopy(
        `${pixels} px @ ${dpi} DPI = ${mm.toFixed(3)} mm (${(mm / 25.4).toFixed(4)} in)`
      );
    } catch (err) {
      vscode.window.showErrorMessage(String(err.message || err));
    }
  });

  const scaleCmd = vscode.commands.registerCommand("dxfGeometry.scaleConvert", async () => {
    const raw = await vscode.window.showInputBox({
      prompt: "Enter paperMM, scaleDenominator for 1:N scale (e.g. 25.4, 100)",
      placeHolder: "25.4, 100",
    });
    if (!raw) return;
    try {
      const [paperMM, denom] = parseNumberList(raw, 2);
      const modelMM = paperToModelScale(paperMM, denom);
      await showResultWithCopy(
        `${paperMM} mm @ 1:${denom} = ${modelMM.toFixed(2)} mm (${(modelMM / 1000).toFixed(4)} m)`
      );
    } catch (err) {
      vscode.window.showErrorMessage(String(err.message || err));
    }
  });

  const polyCmd = vscode.commands.registerCommand("dxfGeometry.polylineMetrics", async () => {
    const raw = await vscode.window.showInputBox({
      prompt: "Enter 2D points as x1,y1; x2,y2; ... (e.g. 0,0; 5000,0; 5000,4000; 0,4000)",
      placeHolder: "0,0; 5000,0; 5000,4000; 0,4000",
    });
    if (!raw) return;
    try {
      const pts = parsePointList(raw);
      const openLen = polylineLength(pts, false);
      const closedLen = polylineLength(pts, true);
      const area = polygonArea(pts);
      const box = boundingBox(pts);
      const msg =
        `Vertices: ${pts.length} | Open: ${openLen.toFixed(2)} | Closed: ${closedLen.toFixed(2)} | ` +
        `Area: ${area.toFixed(2)} | BBox: ${box.width.toFixed(2)} x ${box.height.toFixed(2)}`;
      await showResultWithCopy(msg);
    } catch (err) {
      vscode.window.showErrorMessage(String(err.message || err));
    }
  });

  const inspectCmd = vscode.commands.registerCommand("dxfGeometry.inspectActiveDxf", async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor) {
      vscode.window.showWarningMessage("Open an ASCII DXF file in the active editor first.");
      return;
    }
    try {
      const report = inspectAsciiDxf(editor.document.getText());
      const boxText = report.bbox
        ? `${report.bbox.width.toFixed(2)} x ${report.bbox.height.toFixed(2)}`
        : "n/a";
      const layerText = report.layers.length > 0 ? report.layers.join(", ") : "none";
      const warnText = report.warnings.length > 0 ? ` | Warnings: ${report.warnings.join(" ")}` : "";
      const summary =
        `DXF Entities: ${report.totalEntities} | Vertices: ${report.vertexCount} | ` +
        `Layers: [${layerText}] | BBox: ${boxText}${warnText}`;
      await showResultWithCopy(summary);
    } catch (err) {
      vscode.window.showErrorMessage(String(err.message || err));
    }
  });

  context.subscriptions.push(dpiCmd, scaleCmd, polyCmd, inspectCmd);
}

function deactivate() {}

module.exports = { activate, deactivate };
