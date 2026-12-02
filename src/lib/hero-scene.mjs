// The hero's four steps (2026-12-01 blueprint redesign). Each step is plain
// numbers (decimetres, world space); scene() turns any blend of two steps into
// SVG attributes, keyed by element name.
//
// The same module runs twice: at build time, to write the first step into the
// HTML, and in the browser, to redraw the blend on every scroll frame. So the
// markup and the motion can never disagree about the geometry.
//
//   0 desk    → a display on a stand, a keyboard and a Mac mini on a desk
//   1 sofa    → the display lifts and grows into a TV; the desk lowers into a
//               TV stand; the Mac mini is swapped for a MacBook
//   2 meeting → the TV grows into a projector screen; the stand becomes a long,
//               narrow meeting table; the MacBook is put away in a cupboard
//   3 phone   → the room fades and the drawing turns to face the phone head-on,
//               showing the app: the bridge into the feature section

import { iso } from './iso.mjs';

export const K = 13;

const base = {
  legs: 1, legW: 0.4, roller: 0, stand: 0, kb: 0, mini: 0, cup: 0, zoom: 0,
};
export const STATES = [
  { ...base, // 0 · from your desk
    desk: { x: 0, y: 0, z: 7.2, w: 17, d: 7.5, h: 0.4 },
    screen: { x: 2.5, y: 1.1, z: 9.5, w: 12, d: 0.28, h: 7 },
    stand: 1, kb: 1, mini: 1,
    lap: { x: 12.2, y: 3.8, z: 7.6, o: 0 },
    phone: { x: 1.6, y: 12.4, z: 12, w: 3.4, l: 7 },
  },
  { ...base, // 1 · on the sofa
    desk: { x: -2, y: 0, z: 0, w: 22, d: 5, h: 4.2 }, legs: 0,
    screen: { x: -1, y: 0.5, z: 7.6, w: 20, d: 0.3, h: 11.25 },
    lap: { x: 14.6, y: 1.4, z: 4.2, o: 1 },
    phone: { x: 2, y: 19, z: 12, w: 4.4, l: 9.1 },
  },
  { ...base, // 2 · in a meeting
    desk: { x: 4, y: 5, z: 7.2, w: 9, d: 21, h: 0.45 }, legW: 0.6,
    screen: { x: -5, y: 0.3, z: 9.5, w: 30, d: 0.06, h: 17 }, roller: 1,
    cup: 1,
    lap: { x: 22.6, y: 1.5, z: 2.4, o: 0 },
    phone: { x: -5, y: 17, z: 13, w: 5, l: 10.3 },
  },
];
// 3 · from where you are: the meeting step, zoomed into the phone
STATES.push({ ...STATES[2], zoom: 1 });

const lerpN = (a, b, t) => a + (b - a) * t;
export function blend(a, b, t) {
  if (typeof a === 'number') return lerpN(a, b, t);
  const o = {};
  for (const k of Object.keys(a)) o[k] = blend(a[k], b[k], t);
  return o;
}

const N_MINI = 12, N_KB = 3, N_FOOT = 3, N_PHONE = 4, N_LAP = 3;
export const COUNTS = { mini: N_MINI, kb: N_KB, foot: N_FOOT, phone: N_PHONE, lap: N_LAP };
// Screen content is drawn for a 12×7 display and scaled onto whatever the screen is.
export const SCR_W = 12, SCR_H = 7;
// Phone content is drawn for a 3.4×7 phone.
export const PH_W = 3.4, PH_L = 7;
const CUP = { x: 21.5, y: 0.6, w: 5.8, d: 3.6, h: 6.6 };

export function scene(st, pad = 30) {
  const { pt, line, box, rbox, frontM, topM, viewBox } = iso(K);
  const A = {};
  const B = (id, b) => {
    const f = box(b.x, b.y, b.z, b.w, b.d, b.h);
    A[`${id}-r`] = { points: f.right }; A[`${id}-f`] = { points: f.front }; A[`${id}-t`] = { points: f.top };
  };
  const R = (id, b, n) => {
    const r = rbox(b.x, b.y, b.z, b.w, b.d, Math.max(b.h, 0.001), b.r, Math.max(b.h, 0.001) / n);
    r.layers.forEach((m, i) => { A[`${id}-l${i}`] = { transform: m, width: b.w, height: b.d, rx: b.r }; });
    r.sil.forEach((l, i) => { A[`${id}-s${i}`] = l; });
  };
  const z = st.zoom;

  // desk / TV stand / meeting table
  const D = st.desk, S = D.z + D.h;
  const lw = st.legW, li = 0.5;
  [[D.x + li, D.y + li], [D.x + D.w - li - lw, D.y + li], [D.x + li, D.y + D.d - li - lw], [D.x + D.w - li - lw, D.y + D.d - li - lw]]
    .forEach(([x, y], i) => B(`leg${i}`, { x, y, z: 0, w: lw, d: lw, h: Math.max(D.z, 0.001) }));
  A.legs = { opacity: st.legs };
  B('desk', D);
  A['desk-bevel'] = { transform: topM(D.x, D.y, S), width: Math.max(D.w - 0.6, 0), height: Math.max(D.d - 0.6, 0) };

  // screen: display / TV / projector screen
  const Q = st.screen;
  R('foot', { x: Q.x + Q.w / 2 - 1.3, y: Q.y - 0.1, z: S, w: 2.6, d: 2.0, h: 0.12, r: 0.35 }, N_FOOT);
  B('neck', { x: Q.x + Q.w / 2 - 0.45, y: Q.y + 0.25, z: S + 0.12, w: 0.9, d: 0.22, h: Math.max(Q.z - S + 0.4, 0.001) });
  A.stand = { opacity: st.stand };
  B('scr', Q);
  A['scr-c'] = { transform: `${frontM(Q.x, Q.y + Q.d, Q.z + Q.h)} scale(${(Q.w / SCR_W).toFixed(4)} ${(Q.h / SCR_H).toFixed(4)})` };
  B('roll', { x: Q.x - 0.8, y: Q.y - 0.2, z: Q.z + Q.h, w: Q.w + 1.6, d: 0.6, h: 0.7 });
  A.roller = { opacity: st.roller };

  // the cupboard the MacBook is put away in (meeting)
  B('cup', { ...CUP, z: 0 });
  A['cup-c'] = { transform: frontM(CUP.x, CUP.y + CUP.d, CUP.h) };
  A.cup = { opacity: st.cup };

  // keyboard (desk only)
  R('kb', { x: 3.4, y: 4.3, z: S, w: 7.6, d: 2.4, h: 0.16, r: 0.18 }, N_KB);
  A['kb-keys'] = { transform: topM(3.4, 4.3, S + 0.16) };
  A.kb = { opacity: st.kb };

  // Mac mini (desk only)
  const MX = 12.4, MY = 3.6, MW = 2.6, MH = 1.05;
  R('mini', { x: MX, y: MY, z: S, w: MW, d: MW, h: MH, r: 0.42 }, N_MINI);
  A['mini-top'] = { transform: topM(MX, MY, S + MH) };
  A['mini-front'] = { transform: frontM(MX, MY + MW, S + MH) };
  A.mini = { opacity: st.mini };

  // MacBook (sofa; slides into the cupboard for the meeting)
  const L = st.lap, LW = 3.4, LD = 2.4;
  B('lid', { x: L.x, y: L.y - 0.14, z: L.z + 0.14, w: LW, d: 0.14, h: 2.2 });
  A['lid-c'] = { transform: `${frontM(L.x, L.y, L.z + 2.34)} scale(${(LW / SCR_W).toFixed(4)} ${(2.2 / SCR_H).toFixed(4)})` };
  R('lap', { x: L.x, y: L.y, z: L.z, w: LW, d: LD, h: 0.14, r: 0.2 }, N_LAP);
  A.lap = { opacity: L.o };

  // iPhone: iso with its screen layer lifted off, turning to face you as it zooms
  const P = st.phone, sx = P.w / PH_W, sy = P.l / PH_L;
  const GZ = P.z + 1.7 * sx, PR = 0.55 * sx;
  R('ph', { x: P.x, y: P.y, z: P.z, w: P.w, d: P.l, h: 0.32 * sx, r: PR }, N_PHONE);
  const e = 0.16 * sx;
  [[P.x + e, P.y + e], [P.x + P.w - e, P.y + e], [P.x + P.w - e, P.y + P.l - e], [P.x + e, P.y + P.l - e]]
    .forEach(([x, y], i) => { A[`ph-ld${i}`] = line([x, y, P.z + 0.32 * sx], [x, y, GZ]); });
  const C = Math.cos(Math.PI / 6) * K, Sn = 0.5 * K;
  const [ox, oy] = pt(P.x, P.y, GZ);
  const M1 = [C * sx, Sn * sx, -C * sy, Sn * sy, ox, oy];
  const [gx, gy] = pt(P.x + P.w / 2, P.y + P.l / 2, GZ);  // where the phone is, in the drawing
  const F = K * 2.1;                                       // drawing units per phone unit, head-on
  const M2 = [F, 0, 0, F, gx - F * PH_W / 2, gy - F * PH_L / 2];
  const M = M1.map((v, i) => v + (M2[i] - v) * z);
  A['ph-glass'] = { transform: `matrix(${M.map((v) => v.toFixed(3)).join(' ')})` };
  A['ph-body'] = { opacity: Math.max(0, 1 - z * 1.5) };
  A['ph-iso'] = { opacity: Math.max(0, 1 - z * 1.25) };         // blue glass + Face ID
  A['ph-app'] = { opacity: Math.min(1, Math.max(0, (z - 0.12) / 0.55)) }; // the app, head-on
  A.room = { opacity: Math.max(0, 1 - z * 1.8) };
  A.zl = { opacity: Math.max(0, (z - 0.6) / 0.4) };              // the head-on phone's callouts
  A.room2 = A.room;                                             // the room's callouts
  const at = (u, v) => [M[0] * u + M[2] * v + M[4], M[1] * u + M[3] * v + M[5]];

  // the path a glance takes, phone → screen centre
  const [ax, ay] = pt(P.x + P.w / 2, P.y + P.l * 0.44, GZ);
  const [bx, by] = pt(Q.x + Q.w / 2, Q.y + Q.d, Q.z + Q.h * 0.5);
  const lift = Math.max(90, (ay - by) * 0.55);
  const d = `M${ax.toFixed(1)} ${ay.toFixed(1)} C ${(ax - 10).toFixed(1)} ${(ay - lift).toFixed(1)}, ${(bx - 60).toFixed(1)} ${(by - 40).toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`;
  A.route = { d }; A.pulse = { d };

  const anchors = {
    route: [ax + 4, ay - lift * 0.86],
    phone: pt(P.x, P.y + P.l, P.z),
    phoneFront: pt(P.x + P.w, P.y + P.l, P.z),
    screen: pt(Q.x, Q.y, Q.z + Q.h),
    mini: pt(MX + MW, MY + MW * 0.5, S + MH * 0.5),
    lap: pt(L.x + LW, L.y + LD * 0.5, L.z + 0.07),
    cup: pt(CUP.x + CUP.w, CUP.y + CUP.d * 0.5, CUP.h * 0.55),
    // the head-on phone's parts, for the zoomed callouts (phone units)
    zTouch: at(PH_W, 3.2), zKeys: at(PH_W, 5.75), zMods: at(PH_W, 6.45), zMac: at(0, 0.95),
  };

  let vb = viewBox(pad).split(' ').map(Number);
  if (z > 0.999) {                                          // framed on the phone alone
    const w = PH_W * F, h = PH_L * F;
    vb = [gx - 1.25 * w, gy - 0.62 * h, 2.5 * w, 1.24 * h];
  }
  return { A, anchors, viewBox: vb };
}

// Where each callout's leader goes and where its text sits, given the label size.
export function callouts(an, lab, narrow = false) {
  const c = {};
  const [px, py] = an.phone;
  c.phone = { x1: px, y1: py, x2: px - 2.2 * lab, y2: py + 3.4 * lab, tx: px - 2.2 * lab, ty: py + 4.8 * lab };
  const [sx, sy] = an.screen;
  c.screen = { x1: sx, y1: sy, x2: sx - 2.2 * lab, y2: sy - 2.6 * lab, tx: sx - 2.6 * lab, ty: sy - 3 * lab };
  const [mx, my] = an.mini;
  c.mini = { x1: mx, y1: my, x2: mx + 2.4 * lab, y2: my + 5 * lab, tx: mx + 2.4 * lab, ty: my + 6.5 * lab };
  const [lx, ly] = an.lap;
  c.lap = { x1: lx, y1: ly, x2: lx + 2.4 * lab, y2: ly + 5 * lab, tx: lx + 2.4 * lab, ty: ly + 6.5 * lab };
  const [cx, cy] = an.cup;
  c.cup = { x1: cx, y1: cy, x2: cx, y2: cy + 4.5 * lab, tx: cx, ty: cy + 6 * lab };
  const [rx, ry] = an.route;
  c.route = { tx: rx, ty: ry };
  for (const k of ['zTouch', 'zKeys', 'zMods']) {
    const [x, y] = an[k];
    c[k] = { x1: x + 0.6 * lab, y1: y, x2: x + 3.6 * lab, y2: y, tx: x + 4.2 * lab, ty: y + 0.35 * lab };
  }
  const [qx, qy] = an.zMac;
  c.zMac = { x1: qx - 0.6 * lab, y1: qy, x2: qx - 3.6 * lab, y2: qy, tx: qx - 4.2 * lab, ty: qy + 0.35 * lab };
  if (narrow) {
    // Phone width: labels are 1.7× larger, so they go where there is room —
    // the phone's under its front corner, the screen's running right along its top.
    const [fx, fy] = an.phoneFront;
    c.phone = { x1: fx, y1: fy + 0.4 * lab, x2: fx, y2: fy + 2 * lab, tx: fx, ty: fy + 4 * lab };
    c.screen = { x1: sx, y1: sy, x2: sx - 0.8 * lab, y2: sy - 2 * lab, tx: sx - 1.4 * lab, ty: sy - 2.6 * lab };
  }
  return c;
}

export const labelSize = (vbw) => +(vbw / 70).toFixed(2);

// ── Phone width ──────────────────────────────────────────────────────────────
// The phone sits in front of the scene instead of beside it: down and to the
// left, with the scene up and to the right, so the pair fills a phone's
// screen corner to corner. The frame is fitted to what is actually visible in
// each step (the hidden cupboard and MacBook are still in the SVG, so the
// drawing's own bounds would push everything left), labels included.
//
// In isometric, (x − y) is how far across the page a point sits and (x + y)
// how far down.
const C30 = Math.cos(Math.PI / 6) * K, S30 = 0.5 * K;
const proj = (x, y, z) => [(x - y) * C30, (x + y) * S30 - z * K];
const corners = (b) => [0, 1].flatMap((i) => [0, 1].flatMap((j) => [0, 1].map((k) =>
  proj(b.x + i * b.w, b.y + j * b.d, b.z + k * b.h))));

// Everything a step shows, as boxes standing on the floor where they have legs.
function visibleBoxes(s) {
  const D = s.desk, Q = s.screen, S = D.z + D.h;
  const out = [{ x: D.x, y: D.y, z: 0, w: D.w, d: D.d, h: S }, Q];
  if (s.roller > 0.5) out.push({ x: Q.x - 0.8, y: Q.y - 0.2, z: Q.z, w: Q.w + 1.6, d: 0.6, h: Q.h + 0.7 });
  if (s.stand > 0.5) out.push({ x: Q.x + Q.w / 2 - 1.3, y: Q.y - 0.1, z: S, w: 2.6, d: 2, h: Q.z - S });
  if (s.mini > 0.5) out.push({ x: 12.4, y: 3.6, z: S, w: 2.6, d: 2.6, h: 1.05 });
  if (s.cup > 0.5) out.push({ ...CUP, z: 0 });
  if (s.lap.o > 0.5) out.push({ x: s.lap.x, y: s.lap.y - 0.14, z: s.lap.z, w: 3.4, d: 2.54, h: 2.34 });
  return out;
}
const phoneBox = (P) => ({ x: P.x, y: P.y, z: P.z, w: P.w, d: P.l, h: 1.7 * (P.w / PH_W) + 0.1 });

// Convex hull (monotone chain), then a separating-axis test between hulls.
function hull(ps) {
  const p = [...ps].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const q of p) { while (lo.length > 1 && cr(lo.at(-2), lo.at(-1), q) <= 0) lo.pop(); lo.push(q); }
  for (const q of p.reverse()) { while (up.length > 1 && cr(up.at(-2), up.at(-1), q) <= 0) up.pop(); up.push(q); }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function apart(A, B, gap) {
  for (const H of [A, B]) {
    for (let i = 0; i < H.length; i++) {
      const [x1, y1] = H[i], [x2, y2] = H[(i + 1) % H.length];
      const n = [y2 - y1, x1 - x2], m = Math.hypot(...n) || 1;
      const pa = A.map((q) => (q[0] * n[0] + q[1] * n[1]) / m), pb = B.map((q) => (q[0] * n[0] + q[1] * n[1]) / m);
      if (Math.min(...pa) - Math.max(...pb) > gap || Math.min(...pb) - Math.max(...pa) > gap) return true;
    }
  }
  return false;
}

export const STATES_NARROW = STATES.map((s) => {
  const P = s.phone, boxes = visibleBoxes(s);
  const left = Math.min(...boxes.map((b) => b.x - (b.y + b.d)));
  const front = Math.max(...boxes.map((b) => b.x + b.w + b.y + b.d));
  const u = left + (P.w + P.l) / 2;                 // the phone's left corner under the scene's left edge
  const scenery = boxes.map((b) => hull(corners(b)));
  const at = (f) => ({ ...P, x: (u + f) / 2 - P.w / 2, y: (f - u) / 2 - P.l / 2, z: 0 });
  // slide the phone up the page until it would come within a hair of the scene
  let f = front + (P.w + P.l) / 2 + 2;
  while (f > 0) {
    const ph = hull(corners(phoneBox(at(f - 0.25))));
    if (!scenery.every((h) => apart(ph, h, 0.9 * K))) break;
    f -= 0.25;
  }
  return { ...s, phone: at(f) };
});

const LABEL_EM = 0.68;                               // a mono character plus its letter-spacing
// The narrow frame for a step: its visible boxes, the phone, and its labels.
export function narrowViewBox(st, pad = 8) {
  if (st.zoom > 0.999) return scene(st, pad).viewBox;
  const pts = [...visibleBoxes(st), phoneBox(st.phone)].flatMap(corners);
  const { anchors } = scene(st);
  const scr = st.roller > 0.5 ? 20 : st.stand > 0.5 ? 18 : 13;
  const frame = (extra) => {
    const all = pts.concat(extra);
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs), y0 = Math.min(...ys);
    return [x0 - pad, y0 - pad, Math.max(...xs) - x0 + 2 * pad, Math.max(...ys) - y0 + 2 * pad];
  };
  let vb = frame([]);
  for (let i = 0; i < 3; i++) {                      // label size depends on the frame; settle it
    const lab = labelSize(vb[2]), font = 1.7 * lab, c = callouts(anchors, lab, true);
    const text = (x, y, n, anchor) => {
      const w = n * LABEL_EM * font, x0 = anchor === 'start' ? x : anchor === 'end' ? x - w : x - w / 2;
      return [[x0, y - 0.8 * font], [x0 + w, y + 0.25 * font]];
    };
    const extra = [...text(c.phone.tx, c.phone.ty, 16, 'middle'), ...text(c.screen.tx, c.screen.ty, scr, 'start')];
    if (st.mini > 0.5) extra.push(...text(c.mini.tx, c.mini.ty, 8, 'middle'));
    if (st.lap.o > 0.5) extra.push(...text(c.lap.tx, c.lap.ty, 12, 'middle'));
    vb = frame(extra);
  }
  return vb.map((v) => +v.toFixed(2));
}
