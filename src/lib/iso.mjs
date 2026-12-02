// Isometric projection for the blueprint figures (2026-12-01 blueprint redesign).
//
// World units are decimetres. x runs right-and-down the page, y left-and-down
// (toward the viewer), z up. Every figure uses this one projection, so line
// weights, angles and scale agree across the page.
//
// box() returns the three faces a viewer at +x +y +z can see. frontM() and
// topM() return SVG transforms that map flat local drawing units (decimetres)
// onto a box's front (y = const) or top (z = const) face, so screen content
// can be drawn flat and land in perspective.

export function iso(K = 10) {
  const C = Math.cos(Math.PI / 6) * K, S = 0.5 * K;
  const f = (n) => +n.toFixed(2);
  const bounds = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
  const P = (x, y, z) => {
    const p = [(x - y) * C, (x + y) * S - z * K];
    bounds.x0 = Math.min(bounds.x0, p[0]); bounds.x1 = Math.max(bounds.x1, p[0]);
    bounds.y0 = Math.min(bounds.y0, p[1]); bounds.y1 = Math.max(bounds.y1, p[1]);
    return p;
  };
  const pt = (x, y, z) => P(x, y, z).map(f);
  const poly = (...ps) => ps.map((p) => pt(...p).join(',')).join(' ');
  const line = (a, b) => { const [x1, y1] = pt(...a); const [x2, y2] = pt(...b); return { x1, y1, x2, y2 }; };
  const box = (x, y, z, w, d, h) => ({
    top: poly([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]),
    right: poly([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]),
    front: poly([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]),
  });
  // Local u runs along +x; local v runs down the face (−z for a front face, +y for a top face).
  const frontM = (x, y, z) => { const [ox, oy] = pt(x, y, z); return `matrix(${f(C)} ${f(S)} 0 ${K} ${ox} ${oy})`; };
  const topM = (x, y, z) => { const [ox, oy] = pt(x, y, z); return `matrix(${f(C)} ${f(S)} ${f(-C)} ${f(S)} ${ox} ${oy})`; };
  // A box with rounded vertical edges, drawn as stacked rounded rects on the
  // z planes (so the corners land in perspective), plus the two vertical
  // silhouette lines where the rounded sides turn away from the viewer.
  const rbox = (x, y, z, w, d, h, r, step = 0.06) => {
    const n = Math.max(2, Math.round(h / step));
    const layers = Array.from({ length: n + 1 }, (_, i) => topM(x, y, z + (h * i) / n));
    for (const [a, b] of [[x, y], [x + w, y], [x + w, y + d], [x, y + d]]) { P(a, b, z); P(a, b, z + h); }
    const k = r / Math.SQRT2;
    const sil = [
      line([x + r - k, y + d - r + k, z], [x + r - k, y + d - r + k, z + h]),
      line([x + w - r + k, y + r - k, z], [x + w - r + k, y + r - k, z + h]),
    ];
    return { layers, sil, w, d, r };
  };
  const viewBox = (pad = 24) =>
    [bounds.x0 - pad, bounds.y0 - pad, bounds.x1 - bounds.x0 + 2 * pad, bounds.y1 - bounds.y0 + 2 * pad].map(f).join(' ');
  return { P, pt, poly, line, box, rbox, frontM, topM, viewBox, f };
}
