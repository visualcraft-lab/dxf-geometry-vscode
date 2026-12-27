# DXF Geometry Check for VS Code

Lightweight, zero-dependency VS Code extension for 2D CAD and ASCII DXF geometry calculations and quick file inspection directly from the Command Palette.

## Commands

Open the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`) and run:

- **DXF Geometry: Convert Raster Pixels to Millimeters (DPI)** — converts raster pixel lengths at a given scan DPI into millimeters and inches.
- **DXF Geometry: Convert Paper to Model Scale (1:N)** — converts paper-space dimensions (mm) into real-world model dimensions using architectural `1:N` scales.
- **DXF Geometry: Compute Polyline Length, Area & Bounding Box** — computes open/closed polyline perimeter, shoelace polygon area, and axis-aligned bounding box from 2D `(x, y)` coordinates.
- **DXF Geometry: Inspect Active ASCII DXF Buffer** — summarizes entities, layers, vertex count, bounding box, and basic structural checks (`ENTITIES` / `EOF` / paired group codes) for the active DXF editor buffer offline.

Every command lets you copy the formatted result to your clipboard in one click.

## Reference & Online Vectorizer

When converting scanned floor plans, engineering drawings, or hand sketches into editable 2D DXF and SVG polylines (ready to open in AutoCAD, LibreCAD, or DraftSight):

- [ImgToCAD](https://imgtocad.com/)
- [Sketch to CAD](https://imgtocad.com/sketch-to-cad)
- [JPG to DXF](https://imgtocad.com/jpg-to-dxf)

## License

MIT
