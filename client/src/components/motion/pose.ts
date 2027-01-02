import { motions, type MotionId } from "./profiles.ts";
export type Vec = [number, number, number];
export const add = (a: Vec, x = 0, y = 0, z = 0): Vec => [a[0] + x, a[1] + y, a[2] + z];
export const sub = (a: Vec, b: Vec): Vec => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: Vec, n: number): Vec => [a[0] * n, a[1] * n, a[2] * n];
export const mix = (a: Vec, b: Vec, n = 0.5) => add(a, ...scale(sub(b, a), n));
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a: Vec) => Math.hypot(...a);
const unit = (a: Vec) => scale(a, 1 / (len(a) || 1));
const rad = Math.PI / 180,
  sn = (d: number) => Math.sin(rad * d),
  cs = (d: number) => Math.cos(rad * d);
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));
const swing = (n: number) => 0.5 - 0.5 * cs(360 * n);
const sides = [-1, 1] as const;
type Side = (typeof sides)[number];
export type Part = {
  a: Vec;
  b: Vec;
  r: number;
  color: string;
  shape: "tube" | "box" | "oval";
  width: number;
  context: boolean;
};
const steel = "#8297b2",
  rubber = "#24364c",
  mint = "#38dacf",
  white = "#e9f2ff",
  orange = "#ff734a",
  shorts = "#344963",
  pad = "#365575",
  skin = "#e8b494",
  shoe = "#c8dae9",
  dark = "#102237";
const holds = [
  "plank",
  "side-plank",
  "copenhagen-plank",
  "l-sit-hold",
  "hollow-body-hold",
  "vacuum-hold",
  "pallof-iso-hold",
];
const alt = [
  "front-dumbbell-raise",
  "cross-body-hammer-curl",
  "renegade-row",
  "bird-dog",
  "dead-bug",
  "bicycle-crunch",
];
export function timing(id: MotionId, t: number) {
  const double = alt.includes(id),
    hold = holds.includes(id);
  const phase = double ? (t * 2) % 1 : t;
  let q = swing(phase),
    duration = double ? 6.4 : hold ? 5 : 3.8,
    label = phase < 0.5 ? "Move" : "Return";
  if (hold) {
    q = 1;
    label = id === "vacuum-hold" ? "Draw in" : "Hold";
  }
  if (
    id === "tempo-bench-press" ||
    id === "paused-barbell-squat" ||
    id === "spoto-press" ||
    id === "pin-press"
  ) {
    const down = id === "tempo-bench-press" ? 3 : 1.7,
      pause = id === "paused-barbell-squat" ? 3 : 1;
    duration = down + pause + 1.4;
    const s = t * duration;
    q = s < down ? smooth(s / down) : 1 - smooth((s - down - pause) / 1.4);
    label = s < down ? "Lower" : s < down + pause ? "Pause" : "Press up";
    if (id === "paused-barbell-squat" && s > down + pause) label = "Stand";
  }
  if (double) label = t < 0.5 ? "Side 1" : "Side 2";
  if (motions[id][0] === "travel") {
    label = "Stride";
    duration = 1.85;
  }
  if (id === "box-jump") label = t < 0.23 ? "Load" : t < 0.52 ? "Jump" : t < 0.78 ? "Land" : "Step down";
  return { q, duration, label, hold };
}

// Two-link inverse kinematics. The pole chooses the bend plane, and reach is
// limited by the actual segment lengths even for targets outside the workspace.
export function solve(base: Vec, goal: Vec, pole: Vec, a: number, b: number): [Vec, Vec] {
  const diff = sub(goal, base);
  const axis: Vec = len(diff) > 0.001 ? unit(diff) : [1, 0, 0];
  const d = Math.max(Math.abs(a - b) + 0.01, Math.min(a + b - 0.01, len(diff)));
  let perp = sub(pole, scale(axis, dot(axis, pole)));
  if (len(perp) < 0.001) {
    const fallback: Vec = Math.abs(axis[2]) < 0.9 ? [0, 0, 1] : [0, 1, 0];
    perp = sub(fallback, scale(axis, dot(axis, fallback)));
  }
  const along = (a * a - b * b + d * d) / (2 * d);
  const mid = add(
    add(base, ...scale(axis, along)),
    ...scale(unit(perp), Math.sqrt(Math.max(0, a * a - along * along)))
  );
  return [mid, add(base, ...scale(axis, d))];
}

export function pose(id: MotionId, t: number) {
  const [family, gear] = motions[id];
  const { q } = timing(id, t);
  const has = (...ids: string[]) => ids.includes(id);
  const parts: Part[] = [];
  function part(
    a: Vec,
    b: Vec,
    r: number,
    color: string,
    shape: Part["shape"] = "tube",
    width = r,
    context = false
  ) {
    parts.push({ a, b, r, color, shape, width, context });
  }
  const rod = (a: Vec, b: Vec, r = 2, color = steel) => part(a, b, r, color);
  const ball = (p: Vec, r: number, c: string) => part(add(p, 0, -r), add(p, 0, r), r, c, "oval");
  const block = (a: Vec, b: Vec, r: number, w: number, c = pad) => part(a, b, r, c, "box", w);
  const line = (a: Vec, b: Vec) => part(a, b, 0.69, mint, "tube", 0.69, true);
  const cable = (a: Vec, b: Vec) => {
    line(a, b);
    ball(b, 3, steel);
  };
  function across(p: Vec, w: number, r = 2, c = steel) {
    rod(add(p, 0, 0, -w), add(p, 0, 0, w), r, c);
  }
  function plate(p: Vec, r = 14, axis: Vec = [0, 0, 1]) {
    const disc = (radius: number, h: number, color: string) =>
      rod(add(p, ...scale(axis, -h)), add(p, ...scale(axis, h)), radius, color);
    disc(r, 2.6, rubber);
    disc(r * 0.79, 2.8, pad);
    disc(r * 0.48, 3, orange);
    disc(r * 0.19, 3.4, white);
  }
  function bar(p: Vec, w = 68, r = 15, ez = false) {
    if (ez) {
      across(p, 10);
      for (const s of sides) {
        rod(add(p, 0, 0, s * 10), add(p, 3, 0, s * 23));
        rod(add(p, 3, 0, s * 23), add(p, 0, 0, s * 33));
        rod(add(p, 0, 0, s * 33), add(p, 0, 0, s * w));
      }
    } else across(p, w);
    for (const s of sides) plate(add(p, 0, 0, s * (w - 7)), r);
  }
  function db(p: Vec, turn = 0, vertical = false) {
    const axis: Vec = vertical ? [0, 1, 0] : [sn(turn), 0, cs(turn)];
    rod(add(p, ...scale(axis, -12)), add(p, ...scale(axis, 12)), 1.8, white);
    for (const s of sides) plate(add(p, ...scale(axis, 10 * s)), 7.3, axis);
  }
  function bench(p: Vec, angle = 0, length = 85) {
    const end = add(p, sn(angle) * length, cs(angle) * length);
    block(p, end, 4, 16);
    for (const k of [0.12, 0.82]) {
      const a = mix(p, end, k);
      rod(a, [a[0], 3, a[2]], 3, rubber);
      across([a[0], 3, a[2]], 21, 2.8, steel);
    }
  }
  function post(x: number, h: number, z = 0) {
    rod([x, 0, z], [x, h, z], 2.5, steel);
    across([x, 2, z], 18);
  }
  function box(x: number, h: number, w = 48) {
    block([x, 0, 0], [x, h, 0], w / 2, 26, rubber);
    block([x, h - 3, 0], [x, h, 0], w / 2, 26, pad);
  }
  const straight = (a: Vec, angle: number, l: number, side = 0): Vec =>
    add(a, l * sn(angle) * cs(side), -l * cs(angle) * cs(side), l * sn(side));
  const altQ = (s: number) => (alt.includes(id) ? ((t < 0.5 ? 1 : -1) === s ? q : 0) : q);
  const kneeling = has("arnold-seated", "single-arm-lat-pulldown");
  const seated = has(
    "arnold-press",
    "seated-dumbbell-press",
    "machine-shoulder-press",
    "pec-deck-fly",
    "machine-chest-press",
    "incline-machine-press",
    "seated-good-morning",
    "seated-calf-raise",
    "seated-row",
    "seated-cable-row",
    "wide-grip-cable-row",
    "seated-leg-curl",
    "leg-extensions",
    "hip-abduction-machine",
    "hip-adduction-machine",
    "seated-calf-raise",
    "machine-tricep-dip",
    "preacher-curl-ez",
    "machine-preacher-curl",
    "cable-preacher-curl",
    "concentration-curl",
    "wrist-curl",
    "seated-good-morning",
    "machine-lateral-raise",
    "lat-pulldown",
    "close-grip-lat-pulldown",
    "reverse-pec-deck",
    "machine-high-row",
    "incline-dumbbell-curl"
  );
  const prone = has("spider-curl", "bent-over-rear-delt-fly", "kelso-shrug", "t-bar-row");
  const benchLift = family === "bench" || family === "lyingArms";
  const incline = id.includes("incline") || id === "dumbbell-skull-crusher";
  const decline = id.includes("decline");
  const isFly = has("dumbbell-fly", "incline-dumbbell-fly");
  const close = id.startsWith("close-grip");
  const single = has("single-leg-rdl", "landmine-rdl");
  const isRow = has("dumbbell-row", "single-arm-dumbbell-row");
  const floor = id === "floor-press";
  const jump = family === "jump";
  const march = family === "travel";
  const hipLift = family === "bridge";
  const squat = family === "squat",
    lunge = family === "lunge",
    hinge = family === "hinge";
  const lowPush = family === "pushup" || family === "plank";
  const legs = family === "legPress";
  const overhead = family === "overhead";
  const shrug = family === "shrug";
  const hipMachine = id === "hip-adduction-machine" || id === "hip-abduction-machine";
  const sidePlank = family === "side";
  const pullup = family === "pullup",
    hanging = family === "hang";
  const pull = family === "pulldown";
  const peak = (a: number, b: number) => smooth((t - a) / (b - a));
  const pitch = incline ? -60 : decline ? -106 : -90;
  const pike = id === "ab-roller-standing";
  const sumo = id === "sumo-deadlift";
  const rack = id === "rack-pull";
  const trap = id === "trap-bar-deadlift";
  const dead = has("barbell-deadlift", "sumo-deadlift", "trap-bar-deadlift", "rack-pull");
  const swingBell = id === "kettlebell-swing";
  const sled = has("sled-push", "sled-drag-reverse");
  const forward = id === "sled-push";
  const pressDip = id === "push-press" ? smooth(t / 0.16) - smooth((t - 0.16) / 0.18) : 0;
  const lift = id === "push-press" ? peak(0.21, 0.47) - peak(0.58, 0.98) : q;
  const runStep = 360 * t;
  const step = id === "step-ups",
    walk = id === "walking-lunges",
    split = has("split-squat", "bulgarian-split-squat");
  const curtsy = id === "goblet-curtsy-lunge";
  const support = id === "bulgarian-split-squat";
  const jumpX = Number(jump) * 83 * (peak(0.24, 0.5) - peak(0.78, 0.975)),
    jumpY = Number(jump) * 43 * (peak(0.235, 0.415) - peak(0.81, 0.96));
  const flight = jump ? Math.max(0, sn(180 * clamp((t - 0.23) / 0.27))) * 32 : 0;
  const depth = jump
    ? peak(0.01, 0.18) -
      peak(0.19, 0.33) +
      0.72 * (peak(0.37, 0.51) - peak(0.52, 0.69)) +
      0.35 * (peak(0.72, 0.83) - peak(0.84, 0.99))
    : q;
  let H: Vec = [0, seated ? 55 : 98, 0],
    lean = 0,
    yaw = 0,
    roll = 0;
  let width = 13;
  if (seated) {
    lean = has("incline-dumbbell-curl", "incline-machine-press")
      ? -28
      : has("concentration-curl", "wrist-curl")
        ? 33
        : has("lat-pulldown", "close-grip-lat-pulldown")
          ? -10
          : 0;
    if (id === "seated-good-morning") lean = 64 * q;
    if (id === "seated-calf-raise") H[1] += q * 3;
    bench([-15, 43, 0], 90, 45);
    if (
      has(
        "machine-shoulder-press",
        "seated-dumbbell-press",
        "arnold-press",
        "incline-dumbbell-curl",
        "machine-chest-press",
        "incline-machine-press",
        "pec-deck-fly",
        "hip-abduction-machine",
        "hip-adduction-machine",
        "leg-extensions",
        "seated-leg-curl"
      )
    )
      block([-14, 48, 0], [-14 + sn(lean) * 64, 48 + cs(lean) * 64, 0], 4, 17);
    if (has("reverse-pec-deck", "machine-high-row")) block([17, 63, 0], [17, 107, 0], 4, 13);
  }
  if (kneeling) {
    H = [0, 54, 0];
    width = 14;
  }
  if (benchLift) {
    lean = pitch;
    H = [0, floor ? 11 : decline ? 65 : 54, 0];
    if (!floor) {
      bench(add(H, -1, -14), lean, 87);
      block(add(H, 0, -14), add(H, 24, -14), 4, 16);
    }
  }
  if (squat || jump) {
    width = has("front-squat", "goblet-squat") ? 18 : 17;
    const guided = gear === "machine" || gear === "smith";
    lean = has("front-squat", "goblet-squat", "zercher-squat") ? 21 * depth : guided ? -9 : 32 * depth;
    H = [
      jumpX - (guided ? 12 : 0) - (id === "smith-squat" ? 0 : guided ? 16 : 29) * depth,
      97 - 43 * depth + jumpY + flight,
      0,
    ];
    if (id === "sissy-squat") {
      lean = -32 * q;
      H = [-6 * q, 98 - 19 * q, 0];
      post(11, 147, -30);
    }
    if (jump) box(83, 43, 51);
  }
  if (lunge) {
    const travel = split ? 1 : walk ? peak(0, 0.35) : smooth(q * 1.8);
    const bend = split ? q : step ? 1 - q : smooth((q - 0.23) / 0.77);
    lean = 10 + 6 * bend;
    H = step
      ? [30 * q, 94 + 43 * q, 0]
      : [
          walk ? -39 + 78 * peak(0.04, 0.98) : split ? 0 : -30 * travel,
          split ? 88 - 35 * bend : 97 - 9 * travel - 34 * bend,
          0,
        ];
    if (step) box(44, 42, 45);
    if (support) box(-63, 39, 34);
  }
  if (hinge && !seated) {
    const h = dead || swingBell ? 1 - q : q;
    const bend = sumo
      ? 44
      : trap
        ? 45
        : rack
          ? 25
          : dead
            ? 41
            : single
              ? 10
              : id === "stiff-leg-deadlift"
                ? 6
                : swingBell
                  ? 23
                  : 10;
    lean = h * (sumo ? 50 : trap ? 56 : rack ? 46 : single ? 77 : dead ? 61 : 64);
    H = [-h * (sumo ? 24 : single ? 14 : dead ? 32 : 30), (sumo ? 93 : 98) - h * bend, 0];
    if (rack)
      for (const s of sides) {
        post(1, 66, s * 42);
        rod([-14, 46, s * 42], [20, 46, s * 42], 2);
      }
  }
  if (id === "push-press") {
    H = [-7 * pressDip, 98 - 13 * pressDip, 0];
  }
  if (family === "extension") {
    H = [0, 78, 0];
    lean = 112 - 67 * q;
    block([-20, 43, 0], [6, 69, 0], 6, 19);
    post(-8, 57);
  }
  if (prone) {
    H = [0, 76, 0];
    lean = 51;
    bench([10, 66, 0], 51, 64);
  }
  if (id === "seal-row") {
    H = [0, 96, 0];
    lean = 90;
    bench([-51, 81, 0], 90, 108);
  }
  if (id === "pendlay-row") {
    H = [-30, 79, 0];
    lean = 84;
  }
  if (isRow || id === "meadows-row" || id === "cable-kickback") {
    H = [-16, 87, 0];
    lean = isRow ? 75 : 62;
    if (isRow) bench([-60, 42, -13], 90, 117);
  }
  if (id === "straight-arm-pulldown") lean = 16;
  if (id === "donkey-calf-raise") {
    H = [0, 98 + 10 * q, 0];
    lean = 77 + 9 * q;
    box(82, 65);
  }
  if (id === "standing-calf-raise") H[1] += 10 * q;
  if (id === "tibialis-raise") {
    H = [-27, 94, 0];
    lean = 0;
    block([-39, 0, 0], [-39, 185, 0], 3, 36);
  }
  if (id === "pallof-iso-hold") H[1] = 91;
  if (pullup || hanging) {
    H = [-4, pullup ? 102 + 58 * q : 106 + 5 * q, 0];
    lean = pullup ? -8 * q : hanging ? -7 * q : 0;
  }
  if (id === "inverted-row") {
    lean = 69 - 19 * q;
    H = [-122 + 90.9 * sn(lean), 8 + 90.9 * cs(lean), 0];
  }
  if (id === "nordic-hamstring-curl") {
    lean = 5 + 67 * q;
    H = [46 * sn(lean), 9 + 46 * cs(lean), 0];
    across([-39, 16, 0], 22, 5, pad);
  }
  if (hipLift) {
    const elevated = id === "hip-thrust";
    H = elevated ? [0, 23 + 32 * q, 0] : [0, 11 + 32 * q, 0];
    lean = elevated ? -55 - 35 * q : -90 - 34 * q;
    if (elevated) box(-60, 42, 34);
  }
  if (lowPush) {
    const row = id === "renegade-row",
      low = id === "plank";
    const raised = id === "deficit-push-ups" ? 14 : row ? 8 : 0;
    const height = low ? 37 : row ? 69 : 68 + raised - (id === "deficit-push-ups" ? 61 : 47) * q;
    lean = 90 - Math.asin((height - 13) / 146.8) / rad;
    H = [-136 + (row ? 88.9 : 90.8) * sn(lean), 13 + (row ? 88.9 : 90.8) * cs(lean), 0];
    width = row ? 27 : 10;
  }
  if (family === "rollout") {
    const angle = 10 + 62 * q;
    H = pike
      ? [90.7 * sn(23 + 56 * q), 10 + 90.7 * cs(23 + 56 * q), 0]
      : [46 * sn(angle), 9 + 46 * cs(angle), 0];
    lean = pike ? 159 - 63 * q : 81 + 13 * q;
  }
  if (sidePlank) {
    lean = 90;
    roll = 90;
    H = [0, 57, 0];
    box(-95, id === "copenhagen-plank" ? 59 : 42, 34);
  }
  if (id === "handstand-hold") {
    H = [0, 124 - 31 * q, 0];
    lean = 180;
    block([-33, 0, 0], [-33, 224, 0], 3, 34);
  }
  if (family === "bird") {
    H = [0, 54, 0];
    lean = 75;
  }
  if (family === "hollow" || family === "deadbug") {
    H = [0, 11, 0];
    lean = id === "hollow-body-hold" ? -68 : -90;
  }
  if (family === "dip" && !seated) {
    const sit = id === "l-sit-hold",
      bd = id === "bench-dips";
    H = bd ? [0, 51 - 26 * q, 0] : [0, sit ? 103 : 103 - 27 * q, 0];
    lean = id === "dips-chest" ? 13 + 18 * q : bd ? 0 : 5;
    if (bd) {
      box(-35, 42, 39);
      box(89, 42, 36);
    }
  }
  if (legs) {
    H = [0, 55, 0];
    lean = -44;
    bench([-9, 44, 0], -44, 73);
    block([-12, 42, 0], [24, 42, 0], 4, 20);
  }
  if (id === "leg-curls") {
    H = [0, 68, 0];
    lean = 90;
    bench([-41, 54, 0], 90, 113);
  }
  if (id === "russian-twist") {
    H = [0, 11, 0];
    lean = -32;
    yaw = -55 + 110 * q;
  }
  if (has("woodchopper", "cable-woodchopper")) {
    yaw = -51 + 102 * q;
    H[1] = 93;
  }
  if (id === "cable-crunch") {
    H = [-16, 51, 0];
    lean = 15 + 62 * q;
  }
  if (id === "reverse-crunch") {
    H = [0, 38 + 17 * q, 0];
    lean = -66 - 17 * q;
    bench([17, 16, 0], -66, 108);
  }
  if (id === "decline-situp") {
    H = [0, 54, 0];
    lean = -110 + 100 * q;
    bench([14, 45, 0], -110, 105);
  }
  if (id === "bicycle-crunch") {
    H = [0, 12, 0];
    lean = -62;
    yaw = 27 * sn(360 * t);
  }
  if (id === "dragon-flag") {
    const a = 68 - 62 * q;
    lean = -90 - a;
    H = [56 * cs(a), 18 + 56 * sn(a), 0];
  }
  if (march) {
    H = [0, (forward ? 77 : 94) + 2 * cs(runStep * 2), 0];
    lean = forward ? 47 : sled ? -12 : 0;
  }
  if (id === "medicine-ball-slam") {
    const bend = peak(0.07, 0.38) - peak(0.63, 0.94);
    lean = 63 * bend;
    H = [-24 * bend, 98 - 49 * bend, 0];
  }
  const up: Vec = [sn(lean), cs(lean), 0];
  const forwardVec: Vec = [cs(lean), -sn(lean), 0];
  const lateral: Vec = [-forwardVec[0] * sn(yaw + roll), -forwardVec[1] * sn(yaw + roll), cs(yaw + roll)];
  const face: Vec = [forwardVec[0] * cs(yaw + roll), forwardVec[1] * cs(yaw + roll), sn(yaw + roll)];
  const local = (h: number, x = 0, z = 0) =>
    add(add(add(H, ...scale(up, h)), ...scale(face, x)), ...scale(lateral, z));
  const S = local(56 + (shrug ? 6 * q : 0), id === "kelso-shrug" ? -6 * q : 0);
  const feet: Vec[] = [],
    hands: Vec[] = [],
    elbows: Vec[] = [],
    knees: Vec[] = [];
  const legPressDist = id === "pendulum-calf" ? 89 : 88 - 38 * q;
  const sledAnkle = add(H, legPressDist * 0.71, legPressDist * 0.7);

  const drawLimb = (a: Vec, b: Vec, r: number, r2: number, c: string) => {
    rod(a, b, r, c);
    part(add(a, ...scale(unit(sub(a, b)), r * 0.6)), mix(a, b, 0.94), r2, c, "oval");
  };
  for (const s of sides) {
    const z = s * width,
      hip = sidePlank ? local(0, 0, s * 9) : add(H, 0, 0, s * 9);
    let A: Vec = [0, 8, z],
      pole: Vec = [1, 0, 0],
      footAngle = 0;
    if (seated) A = [45, 8, s * 17];
    if (benchLift) {
      A = [floor ? 65 : 42, 8, s * 25];
      pole = [0, 1, 0];
    }
    if (decline && benchLift) A = [66, 23, s * 15];
    if (squat || jump) {
      A = [jumpX, 8 + jumpY + flight, z];
      pole = [1, 0, s * 0.35];
      if (jump && t > 0.72) {
        const start = s === 1 ? 0.72 : 0.85;
        const k = smooth((t - start) / 0.15);
        A = [83 * (1 - k), 8 + 43 * (1 - smooth((t - start - 0.08) / 0.07)) + 8 * sn(k * 180), z];
      }
      if (id === "sissy-squat") {
        A = [3 * q, 8 + 11 * q, z];
        footAngle = -40 * q;
      }
    }
    if (sumo) {
      A = [0, 8, s * 39];
      pole = [0.6, 0, s];
    }
    if (kneeling) A = s === 1 ? [47, 8, z] : [-44, 8, z];
    if (lunge) {
      const reach = split ? 1 : smooth(q * 1.8);
      A = s === 1 ? [split ? 31 : 0, 8, z] : [-74 * reach, 9 + 7 * reach, z];
      if (s === -1) footAngle = -37 * reach;
      if (support && s === -1) {
        A = [-63, 47, z];
        footAngle = 168;
      }
      if (curtsy && s === -1) A[2] += 45 * reach;
      if (step) A = s === 1 ? [44, 50, z] : [-12 + 48 * smooth(q), 8 + 42 * q + 10 * sn(180 * q), z];
      if (walk) {
        const k = s === 1 ? peak(0, 0.32) : peak(0.66, 1);
        A = [-39 + 78 * k, 8 + 14 * sn(180 * k), z];
        footAngle = 0;
      }
      if (s === -1 && !split && !step && !walk) A[1] += 13 * sn(180 * reach);
    }
    if (hinge && !seated && !sumo) A = [0, 8, s * 16];
    if (single && s === -1) A = add(hip, -89 * sn(lean), -89 * cs(lean), 0);
    if (id === "seated-good-morning" || id === "concentration-curl") A = [41, 8, s * 34];
    if (id === "back-extension") {
      A = [-62, 14, z];
      pole = [1, -1, 0];
    }
    if (prone) A = [-49, 8, s * 19];
    if (isRow && s === -1) A = [-53, 52, z];
    if (id === "seal-row") {
      A = [-88, 88, z];
      footAngle = -75;
    }
    if (has("seated-row", "seated-cable-row", "wide-grip-cable-row")) A = [84, 27, s * 15];
    if (has("seated-leg-curl", "leg-extensions")) {
      const angle = id === "leg-extensions" ? 90 * q : 88 - 104 * q;
      A = [46 + 45 * sn(angle), 55 - 45 * cs(angle), z];
    }
    if (hipMachine) {
      const angle = 6 + 39 * (id === "hip-abduction-machine" ? q : 1 - q);
      A = [46 * cs(angle), 10, s * (9 + 46 * sn(angle))];
      pole = [cs(angle), 0, s * sn(angle)];
    }
    if (id === "leg-curls") {
      A = [-46 - 45 * cs(102 * q), 68 + 45 * sn(102 * q), z];
      pole = [0, -1, 0];
      footAngle = -90 - 102 * q;
    }
    if (family === "calf" && id !== "tibialis-raise") {
      A = [(seated ? 45 : 0) + 4 * q, 8 + 11 * q, z];
      footAngle = -38 * q;
    }
    if (id === "tibialis-raise") footAngle = 31 * q;
    if (id === "pallof-iso-hold") A = [s * 26, 8, z];
    if (hanging || pullup) {
      const a = id === "hanging-knee-raise" ? 103 * q : id === "hanging-leg-raise" ? 90 * q : 0;
      A = straight(hip, a, hanging ? 90 : 89);
      if (id === "hanging-knee-raise") A = add(straight(hip, a, 46), 0, -44, 0);
      if (pullup) A = add(hip, -20, -87, 0);
      footAngle = a;
    }
    if (id === "inverted-row") {
      A = [-122, 8, z];
      pole = [0, 1, 0];
      footAngle = 64;
    }
    if (id === "nordic-hamstring-curl" || id === "cable-crunch") {
      A = [-44, 8, z];
      pole = [1, -1, 0];
      footAngle = -164;
    }
    if (hipLift) {
      A = [44, 8, z];
      pole = [1, 1, 0];
      if (id === "glute-bridge" && s === -1) {
        A = add(hip, 61, 66, 0);
        footAngle = 125;
      }
    }
    if (lowPush) {
      A = [-136, 13, z];
      footAngle = -47;
    }
    if (family === "rollout") {
      A = pike ? [0, 10, z] : [-45, 8, z];
      pole = [1, -1, 0];
      footAngle = pike ? -44 : -164;
    }
    if (sidePlank) {
      A = [-90.9, 57 + s * 9, 0];
      pole = [0, 0, 1];
      if (id === "copenhagen-plank" && s === -1) A = [-67, 45, 32];
      footAngle = 0;
    }
    if (family === "bird") {
      const e = altQ(-s);
      A = [-44 - 46.7 * e, 8 + 46 * e, z];
      pole = [1, -1, 0];
      footAngle = -162 + 70 * e;
    }
    if (id === "handstand-hold") {
      A = add(H, -22, 88, z);
      pole = [-1, 0, 0];
      footAngle = 164;
    }
    if (family === "hollow") {
      A = add(hip, 87, 23, 0);
      pole = [0, 1, 0];
      footAngle = 36;
    }
    if (family === "deadbug" || id === "bicycle-crunch") {
      const e = id === "dead-bug" ? altQ(-s) : 0.5 + 0.5 * s * sn(t * 360);
      A = add(hip, 44 + 44 * e, 46 - 31 * e, 0);
      pole = [-1, 1, 0];
      footAngle = 70;
    }
    if (id === "bench-dips") {
      A = [85, 50, z];
      pole = [0, 1, 0];
      footAngle = 70;
    }
    if (id === "l-sit-hold") {
      A = add(hip, 90.99, 0, 0);
      pole = [0, 1, 0];
      footAngle = 78;
    }
    if (has("tricep-dips", "dips-chest")) {
      A = add(hip, -48, -58, 0);
      footAngle = -53;
    }
    if (legs) {
      A = add(sledAnkle, 0, 0, z);
      pole = [-1, 1, 0];
      footAngle = 105 - (id === "pendulum-calf" ? 48 * q : 0);
    }
    if (id === "russian-twist") {
      A = [68, 8, z];
      pole = [0, 1, 0];
      footAngle = 34;
    }
    if (id === "reverse-crunch") {
      A = add(hip, 59 - 54 * q, 50 + 28 * q, 0);
      pole = [-1, 1, 0];
      footAngle = 76;
    }
    if (id === "decline-situp") {
      A = [65, 41, z];
      pole = [0, 1, 0];
    }
    if (id === "dragon-flag") {
      const a = 68 - 62 * q;
      const tuck = t > 0.5 ? sn((t - 0.5) * 360) : 0;
      A = add(hip, 89.9 * cs(a) - 49 * tuck, 89.9 * sn(a) - 22 * tuck, 0);
      pole = [-1, 1, 0];
      footAngle = a;
    }
    if (march) {
      const phase = (t + (s === 1 ? 0.5 : 0)) % 1;
      A = [
        (forward ? -46 : 0) + (sled && !forward ? -1 : 1) * 28 * cs(360 * phase),
        8 + Math.max(0, -sn(360 * phase)) * 15,
        z,
      ];
      footAngle = forward ? -38 : 0;
    }
    const [K, F] = solve(hip, A, pole, 46, 45);
    feet.push(F);
    knees.push(K);
    drawLimb(hip, K, 7.1, 10.1, skin);
    drawLimb(hip, mix(hip, K, 0.58), 10.4, 11, shorts);
    ball(K, 7, skin);
    drawLimb(K, F, 4.6, 7, skin);
    rod(mix(K, F, 0.67), F, 5.6, white);
    const toe = add(F, 17 * cs(footAngle), 17 * sn(footAngle), 0);
    rod(add(F, -4 * cs(footAngle), -4 * sn(footAngle), 0), toe, 6, shoe);
    rod(add(F, 0, -5, 0), add(toe, 0, -5, 0), 2.6, orange);
    if (hipMachine) ball(add(K, 0, 0, s * (id === "hip-abduction-machine" ? 9 : -9)), 7, pad);
    if (has("leg-curls", "leg-extensions", "seated-leg-curl")) {
      const roller = mix(K, F, 0.82);
      across(roller, 21, 7, pad);
      rod(add(K, 0, 0, s * 7), add(roller, 0, 0, s * 7), 2, steel);
    }
    if (id === "seated-calf-raise") rod(add(K, 0, 8, -7), add(K, 0, 8, 7), 6, pad);
    if (has("seated-row", "seated-cable-row", "wide-grip-cable-row")) block([94, 11, z], [109, 40, z], 3, 8);
  }
  // Body orientation is defined by the spine and the shoulder line.
  const breath = holds.includes(id) ? swing(t) : 0;
  const waist = local(
    25,
    id === "vacuum-hold" ? -4 * breath : id === "cable-crunch" ? 9 * q : family === "abs" ? -4 * q : 0
  );
  part(local(-8), local(16), 13, shorts, "tube", 18);
  part(local(9), waist, 11 - (id === "vacuum-hold" ? 3 * breath : 0), mint, "tube", 14);
  part(waist, local(53), 13, mint, "tube", 18);
  part(local(22), local(61), 14 + breath, mint, "oval", 23);
  const head = local(75, 2);
  rod(local(52), local(68), 7, skin);
  part(local(63, 2), local(88, 2), 10, skin, "oval", 10.2);
  part(local(77), local(89), 10.5, dark, "oval", 11);
  ball(add(head, ...scale(face, 9)), 2.6, skin);
  const shoulders: Vec[] = [];
  for (const s of sides) {
    const B = add(S, ...scale(lateral, s * 20));
    shoulders.push(B);
    let E: Vec | undefined,
      G: Vec = add(B, 0, -63, 4 * s),
      pole: Vec = [-1, -0.4, 0.3 * s];
    const at = (x: number, y: number, z = 22): Vec => [B[0] + x, B[1] + y, s * z];
    const hand = (x: number, y: number, z = 20): Vec => [x, y, z * s];
    const gripChest = local(43, 18, 7 * s);
    const u = altQ(s);
    if (benchLift) {
      const amount = has("pin-press") ? 32 : has("spoto-press") ? 43 : floor ? 33 : 48;
      const spread = close ? 20 : gear === "db" ? 17 + 18 * q : 34;
      G = at(gear === "smith" ? 7 : 8 * q, 63 - amount * q, spread);
      pole = [1, -0.4, s * (close ? 0.15 : 1.4)];
      if (isFly) {
        G = at(0, 60 * cs(79 * q), 13 + 66 * sn(79 * q));
        pole = [0.6, -1, s];
      }
      if (id === "dumbbell-pullover") {
        G = at(-59 * sn(94 * q), 59 * cs(94 * q), 6);
        pole = [-1, 0, s];
      }
      if (has("skull-crushers", "dumbbell-skull-crusher")) {
        E = at(-9, 30.7, 20);
        G = add(E, -32 * sn(17 + 94 * q), 32 * cs(17 + 94 * q), 0);
      }
      if (id === "jm-press") {
        G = at(2, 63 - 41 * q, 20);
        pole = [1, 0, 0];
      }
      if (id === "tate-press") {
        G = at(5, 62 - 37 * q, 18 - 8 * q);
        pole = [0, 0, s];
      }
    }
    if (squat || id === "reverse-lunge" || id === "seated-good-morning") {
      G = local(56, -11, s * 42);
      pole = [-1, -2, s];
      if (has("front-squat", "zercher-squat")) {
        G = id === "front-squat" ? local(56, 10, 23 * s) : local(52, 26, 12 * s);
        pole = [1, -0.4, s];
      }
      if (gear === "machine") G = local(53, 10, s * 23);
      if (has("sissy-squat", "goblet-squat")) G = id === "sissy-squat" && s === -1 ? [11, 123, -30] : gripChest;
    }
    if (id === "goblet-curtsy-lunge") G = gripChest;
    if (jump) {
      const a = 5 - 50 * depth + 132 * (peak(0.16, 0.35) - peak(0.46, 0.7));
      G = straight(B, a, 61);
    }
    if (hinge && !seated) {
      G = hand(
        single ? B[0] + 3 : 14,
        B[1] - Math.sqrt(63 ** 2 - Math.min(62, single ? 3 : 14 - B[0]) ** 2),
        24
      );
      if (dead) {
        const x = trap ? 0 : 13;
        G = [
          x,
          B[1] - Math.sqrt(63.7 ** 2 - (B[0] - x) ** 2 - (sumo ? 4 : trap ? 10 : 7) ** 2),
          s * (sumo ? 16 : trap ? 30 : 27),
        ];
      }
      if (single && s === -1 && gear === "landmine") G = local(20, 15, -24);
      if (id === "cable-pull-through") G = add(H, 13 - 19 * q, -1 - 31 * q, s * 6);
      if (swingBell) G = at(-32 + 91 * q, -Math.sqrt(59 ** 2 - (-32 + 91 * q) ** 2), 6);
    }
    if (family === "extension" || id === "decline-situp" || (id === "sissy-squat" && s === 1)) G = gripChest;
    if (overhead) {
      const arnold = has("arnold-press", "arnold-seated");
      G = at(
        18 * (1 - lift),
        9 + 53 * lift,
        arnold ? 11 + 24 * sn(lift * 180) + 9 * lift : gear === "bar" ? 29 : 37 - 16 * lift
      );
      pole = [0.1, -1, s * (arnold ? Math.sin(lift * Math.PI) * 1.7 : 0.9)];
      if (id === "landmine-press") G = s === 1 ? at(15 + 33 * q, 3 + 37 * q, 23) : local(21, 8, -21);
      if (id === "cuban-press") {
        const a = 180 * smooth(t < 0.5 ? t * 4 : (1 - t) * 4),
          d = clamp((q - 0.5) * 2);
        E = at(0, 32 * d, 20 + 32 * cs(d * 90));
        G = add(E, 32 * sn(a), -32 * cs(a), 0);
      }
    }
    if (shrug) G = at(gear === "db" ? 0 : 15, -62, 25);
    if (family === "curl") {
      const preacher = id.includes("preacher");
      const concentration = id === "concentration-curl";
      const waiter = id === "waiter-curl";
      const angle = preacher ? 39 : id === "bayesian-cable-curl" ? -22 : concentration ? 11 : 0;
      E = straight(B, angle, 32);
      if (concentration) E = hand(32, 62, 20);
      const flex = (preacher ? 47 : 12) + (preacher ? 96 : 119) * u;
      G = straight(E, flex, 32);
      if (waiter) G[2] = s * 7;
      if (id === "cross-body-hammer-curl")
        G = add(E, 27 * sn(18 + 105 * u), -29 * cs(18 + 105 * u), -30 * u * s);
      if ((concentration || id === "bayesian-cable-curl") && s === -1)
        G = concentration ? hand(36, 61, 34) : local(16, 8, -21);
      if (preacher) block(add(B, 6, -10, s * -5), add(E, 4, -7, s * -5), 5, 10);
      if (id === "wrist-curl") {
        E = hand(19, 64, 17);
        G = hand(58, 62 + 12 * u, 17);
      }
    }
    if (family === "raise") {
      const one = has("cable-lateral-raise", "cable-lateral-behind");
      const a = (id === "lu-raise" ? 172 : 82) * u + 6;
      G = at(6, -62 * cs(a), 20 + 62 * sn(a));
      if (has("front-dumbbell-raise", "cable-front-raise"))
        G = at(62 * sn(a), -62 * cs(a), id === "cable-front-raise" ? 10 : 20);
      if (one && s === -1) G = local(13, 8, -20);
      if (one && s === 1) {
        G[2] -= 21 * (1 - u);
        G[0] += (id === "cable-lateral-behind" ? -21 : 10) * (1 - u);
      }
      if (id === "machine-lateral-raise") {
        E = at(0, -32 * cs(a), 20 + 32 * sn(a));
        G = add(E, 32, 0, 0);
      }
      if (id === "upright-row-ez") {
        G = at(14, -61 + 52 * q, 34);
        pole = [0, 1, s];
      }
    }
    if (family === "triceps") {
      const high = has(
        "overhead-cable-extension",
        "overhead-dumbbell-extension",
        "single-arm-overhead-ext",
        "katana-extension"
      );
      if (high) {
        E = at(0, 31, 18);
        G = add(
          E,
          -32 * sn(117 * (1 - q)),
          32 * cs(117 * (1 - q)),
          s * (id === "overhead-dumbbell-extension" ? -12 : 0)
        );
      } else if (id === "cable-kickback") {
        E = add(B, -31, -7, 0);
        G = straight(E, -73 * q, 32);
      } else {
        E = add(B, 3, -31, 0);
        G = straight(E, 111 - 97 * q, 32);
        G[2] = s * (id === "cross-cable-tricep" ? 9 + 28 * q : 21);
      }
      if (has("cable-kickback", "single-arm-overhead-ext") && s === -1) G = local(13, 11, -19);
    }
    if (family === "fly") {
      const press = has("machine-chest-press", "incline-machine-press", "svend-press");
      const angle = 98 * q - 12;
      const offset =
        id === "low-to-high-cable-fly" ? -44 + 50 * q : id === "high-to-low-cable-fly" ? 10 - 45 * q : 0;
      const radius = Math.sqrt(60 ** 2 - offset ** 2);
      G = at(radius * sn(angle), offset, 8 + radius * cs(angle));
      if (press)
        G = at(
          16 + (incline ? 35 : 43) * q,
          -5 + (incline ? 33 : 0) * q,
          id === "svend-press" ? 5 : 33 - 16 * q
        );
      pole = [-1, -1, s];
    }
    if (family === "rearFly") {
      if (id === "kelso-shrug") G = at(0, -63, 23);
      else if (prone) G = at(4, -61 * cs(85 * q), 24 + 61 * sn(85 * q));
      else G = at(61 * cs(91 * q), 0, 8 + 61 * sn(91 * q));
      pole = [0.4, -1, s];
    }
    if (family === "row") {
      const padRow = has("machine-high-row", "t-bar-row");
      const wide = id === "wide-grip-cable-row";
      if (seated)
        G = at(61 - 44 * q, (padRow ? 43 * (1 - q) : 0) - (wide ? 7 : 19) * q, wide ? 41 : padRow ? 34 : 10);
      else G = at(3 - 20 * q, -63 + 45 * q, gear === "bar" ? 31 : 25);
      if (id === "pendlay-row") G = at(-10 * q, -62 + 45 * q, 27);
      if (id === "meadows-row" && s === -1) G = hand(18, 58, 20);
      if (isRow && s === -1) G = hand(48, 51, 13);
      pole = seated ? [-1, -0.95, wide ? s * 0.65 : s * 0.15] : [-1, 1, 0.25 * s];
    }
    if (family === "face") {
      G = at(62 - 50 * q, 19 * q, 14 + 19 * q);
      pole = [-1, -0.5, s * 1.2];
    }
    if (pull) {
      if (id === "straight-arm-pulldown") G = at(62 * sn(122 - 119 * q), -62 * cs(122 - 119 * q), 24);
      else G = at(11 + 11 * q, (close ? 60 : 55) - (close ? 65 : 60) * q, kneeling ? 23 : close ? 9 : 48);
      pole = [-1, -1, close ? s * 0.25 : s];
      if (kneeling && s === -1) G = hand(42, 63, 12);
    }
    if (pullup || hanging) {
      G = hand(5, 219, id === "chin-ups" ? 18 : id === "neutral-grip-pull-ups" ? 23 : 35);
      pole = [0.2, -1, s];
    }
    if (family === "inverted") {
      G = hand(-16, 116, 29);
      pole = [-1, -1, s * 0.45];
    }
    if (lowPush) {
      G = hand(
        0,
        id === "deficit-push-ups" ? 19 : id === "plank" ? 5 : id === "renegade-row" ? 8 : 5,
        id === "diamond-push-ups" ? 5 : 24
      );
      if (id === "plank") {
        G = at(32, -32, 20);
        E = at(0, -32, 20);
      }
      if (id === "renegade-row") G = add(G, -26 * u, 39 * u, 0);
      pole = [-1, 0, id === "diamond-push-ups" ? 0 : s * 0.45];
    }
    if (family === "rollout") {
      const dx = Math.sqrt(Math.max(0, 63 ** 2 - (S[1] - 11) ** 2));
      G = hand(S[0] + dx, 11, 12);
    }
    if (family === "dip") {
      G = hand(id === "bench-dips" ? -20 : 0, id === "bench-dips" ? 47 : seated ? H[1] + 27 - 33 * q : 96, 29);
      pole = [-1, 0, s * 0.2];
    }
    if (family === "handstand") {
      G = hand(0, 5, 32);
      pole = [1, 0, s];
    }
    if (hipLift) G = id === "hip-thrust" ? add(H, 7, 12, s * 27) : hand(-7, 6, 29);
    if (family === "deadbug") G = at(-63 * sn(90 * u), 63 * cs(90 * u), 20);
    if (family === "hollow") G = at(-59, 20, 21);
    if (id === "reverse-crunch" || id === "dragon-flag") {
      G = at(-34, -4, 15);
      pole = [0, 1, s];
    }
    if (id === "bicycle-crunch" || id === "cable-crunch") {
      G = local(73, -2, s * 14);
      pole = [1, 0, s];
    }
    if (family === "bird") {
      G = at(63.6 * sn(90 * u), -63.4 * cs(90 * u), 19);
      pole = [-1, -1, 0];
    }
    if (sidePlank) {
      G = s === -1 ? add(B, 0, -32, 32) : add(B, 0, 63, 0);
      pole = [0, -1, 0];
    }
    if (id === "nordic-hamstring-curl") {
      G = at(10 + 22 * q, -Math.min(54, B[1] - 6), 22);
      pole = [-1, 0, s];
    }
    if (family === "vacuum") G = local(13, 7, s * 17);
    if (id === "donkey-calf-raise") G = hand(79, 70, 20);
    if (family === "rotate") {
      G = local(has("woodchopper") ? 70 - 58 * q : 42, id === "pallof-press" ? 19 + 37 * q : 52, 5 * s);
      pole = [-1, -1, s];
    }
    if (legs) G = hand(8, 60, 25);
    if (id === "leg-curls") G = hand(70, 48, 19);
    if (march) {
      if (sled) G = at(forward ? 57 : 53, forward ? -20 : -30, 27);
      else if (id === "suitcase-carry" && s === -1) G = at(18 * cs(runStep), -58, 24);
    }
    if (family === "slam") {
      const a = 171 - 148 * peak(0.06, 0.36) + 148 * peak(0.64, 0.96);
      G = at(59 * sn(a), -59 * cs(a), 10);
    }
    const [J, P] = solve(B, G, E ? sub(E, B) : pole, 32, 32);
    hands.push(P);
    elbows.push(J);
    ball(B, 8, mint);
    drawLimb(B, J, 5.8, 7.3, skin);
    rod(B, mix(B, J, 0.3), 8.1, mint);
    ball(J, 5.6, skin);
    drawLimb(J, P, 4.2, 5.7, skin);
    rod(mix(J, P, 0.72), mix(J, P, 0.85), 4.9, dark);
    ball(P, 5.5, skin);
    if (
      gear === "db" &&
      !has(
        "dumbbell-pullover",
        "overhead-dumbbell-extension",
        "goblet-squat",
        "goblet-curtsy-lunge",
        "waiter-curl"
      ) &&
      !(s === -1 && (isRow || has("single-arm-overhead-ext", "concentration-curl", "suitcase-carry")))
    ) {
      const neutral =
        has(
          "hammer-curl",
          "hammer-curls",
          "cross-body-hammer-curl",
          "tate-press",
          "renegade-row",
          "farmers-walk",
          "walking-lunges",
          "suitcase-carry",
          "step-ups",
          "split-squat",
          "bulgarian-split-squat"
        ) ||
        isFly ||
        isRow;
      const turn = neutral
        ? 90
        : has("arnold-press", "arnold-seated")
          ? 180 * (1 - q) * s
          : id === "zottman-curl"
            ? 180 * s * (peak(0.41, 0.58) - peak(0.87, 1))
            : 0;
      db(P, turn, id === "tate-press");
    }
    if (gear === "cable") {
      if (family === "fly")
        cable(
          P,
          hand(-55, id === "high-to-low-cable-fly" ? 193 : id === "low-to-high-cable-fly" ? 17 : 142, 117)
        );
      if (family === "rearFly") cable(P, hand(94, 150, -58));
      if (family === "raise" && id !== "cable-front-raise" && s === 1)
        cable(P, [id === "cable-lateral-behind" ? -25 : 17, 9, -43]);
      if (id === "bayesian-cable-curl" && s === 1) cable(P, [-83, 13, s * 20]);
      if (id === "cable-kickback" && s === 1) cable(P, [110, 12, 22]);
      if (has("cross-cable-tricep", "katana-extension"))
        cable(P, hand(id === "katana-extension" ? -65 : 62, id === "katana-extension" ? 92 : 192, -60));
    }
    if (id === "lu-raise") plate(P, 8, [1, 0, 0]);
    if (
      gear === "machine" &&
      has(
        "pec-deck-fly",
        "machine-chest-press",
        "incline-machine-press",
        "reverse-pec-deck",
        "machine-high-row",
        "machine-shoulder-press",
        "machine-tricep-dip",
        "t-bar-row",
        "machine-lateral-raise"
      )
    ) {
      const pivot = hand(
        id === "reverse-pec-deck" ? 46 : id === "t-bar-row" ? -66 : -24,
        id === "machine-tricep-dip" ? 35 : id === "t-bar-row" ? 6 : 148,
        38
      );
      const grip = id === "machine-lateral-raise" ? J : P;
      rod(pivot, grip, 2.2, steel);
      ball(pivot, 5, orange);
      rod(pivot, hand(pivot[0], 2, 38), 1.7, rubber);
      if (id === "machine-lateral-raise") ball(J, 8, pad);
      if (id === "incline-machine-press" || id === "machine-high-row" || id === "t-bar-row")
        plate(add(mix(pivot, P, 0.53), 0, 0, s * 8), 12);
      rod(add(P, 0, -9), add(P, 0, 9), 2.3, dark);
    }
    if (has("standing-calf-raise", "hack-squat", "pendulum-squat")) {
      rod(add(B, 0, 8), add(B, 16, 8), 6, pad);
      rod(add(B, 0, 8), add(B, 0, 8, s * 24), 2.3);
      plate(add(B, 0, 8, s * 27), 13);
      if (id === "pendulum-squat") rod(add(B, 0, 8, s * 20), [99, 150, s * 40], 2.6);
      else rod([B[0] - 10 - (id === "hack-squat" ? 17 : 0), 0, s * 41], [B[0] + 7, 185, s * 41], 2.4);
    }
    if (gear === "smith") {
      const bx = benchLift ? S[0] + 7 : id === "donkey-calf-raise" ? 0 : -32;
      post(bx, 188, s * 51);
    }
    if (family === "dip" && !seated && id !== "bench-dips") {
      rod([-19, 96, s * 29], [22, 96, s * 29], 3);
      post(-19, 96, s * 29);
    }
    if (id === "deficit-push-ups") boxHandle(s);
  }
  function boxHandle(s: Side) {
    block([0, 0, s * 24], [0, 14, s * 24], 12, 6, rubber);
  }
  const mid = mix(hands[0], hands[1]);
  const loading = gear === "bar" || gear === "smith" || gear === "ez";
  if (loading) {
    if (id === "hip-thrust") bar(add(H, 0, 13), 76, 18);
    else if (id === "donkey-calf-raise") bar(add(H, 0, 14), 70, 15);
    else if (id === "zercher-squat") bar(mix(elbows[0], elbows[1]), 71, 16);
    else if (id === "front-squat") bar(mid, 70, 17);
    else if (trap) {
      for (const s of sides) {
        rod(add(mid, -17, 0, s * 30), add(mid, 17, 0, s * 30), 2);
        for (const k of sides) rod(add(mid, 17 * k, 0, s * 30), add(mid, 0, 0, s * 46), 2);
        rod(add(mid, 0, 0, s * 46), add(mid, 0, 0, s * 72), 2);
        plate(add(mid, 0, 0, s * 61), 21);
      }
    } else
      bar(
        mid,
        gear === "ez" ? 50 : family === "curl" ? 54 : 72,
        dead || id === "pendlay-row" ? 21 : gear === "ez" || family === "curl" ? 11 : 16,
        gear === "ez"
      );
  }
  if (
    gear === "db" &&
    has(
      "dumbbell-pullover",
      "overhead-dumbbell-extension",
      "goblet-squat",
      "goblet-curtsy-lunge",
      "waiter-curl"
    )
  )
    db(add(mid, 0, -6), 0, true);
  if (gear === "plate" && !pullup && id !== "lu-raise") {
    if (id === "weighted-push-ups") plate(local(38, -15), 14, face);
    else if (id === "svend-press") plate(mid, 13);
    else plate(id === "russian-twist" ? mid : local(41, 16), 13, face);
  }
  if (gear === "landmine") {
    const P = hands[1],
      anchor: Vec = id === "meadows-row" ? [P[0], 4, -124] : [154, 3, P[2]];
    rod(anchor, P, 2, steel);
    plate(mix(P, anchor, 0.11), 13, unit(sub(P, anchor)));
    ball(anchor, 6, pad);
  }
  if (gear === "cable") {
    if (
      has(
        "seated-row",
        "seated-cable-row",
        "wide-grip-cable-row",
        "lat-pulldown",
        "close-grip-lat-pulldown",
        "straight-arm-pulldown",
        "cable-curl",
        "cable-preacher-curl",
        "cable-shrug",
        "reverse-grip-pushdown",
        "vbar-pushdown"
      )
    ) {
      across(mid, Math.abs(hands[0][2]) + 6, 1.9, white);
      cable(
        mid,
        pull ? [40, 205, 0] : family === "row" ? [126, 97, 0] : family === "triceps" ? [56, 201, 0] : [65, 6, 0]
      );
    }
    if (id === "single-arm-lat-pulldown") cable(hands[1], [37, 204, 24]);
    if (
      has(
        "tricep-pushdown",
        "tricep-pushdowns",
        "overhead-cable-extension",
        "face-pull",
        "face-pulls",
        "rope-hammer-curl",
        "cable-pull-through",
        "cable-crunch",
        "cable-front-raise"
      )
    ) {
      const high = family === "triceps" || family === "face" || family === "abs";
      const back = has("overhead-cable-extension", "cable-pull-through");
      const pulley: Vec = [back ? -100 : 79, back ? 14 : high ? 193 : 10, 0];
      const join = add(mid, ...scale(unit(sub(pulley, mid)), 23));
      for (const h of hands) rod(h, join, 1.6, white);
      cable(join, pulley);
    }
    if (family === "rotate") cable(mid, [0, id === "woodchopper" ? 189 : 137, -97]);
  }
  if (id === "machine-preacher-curl") {
    across(mid, 31);
    rod(elbows[1], hands[1], 2);
    ball(elbows[1], 6, steel);
  }
  if (swingBell) {
    const p = add(mid, ...scale(unit(sub(mid, S)), 16));
    rod(mid, p, 3);
    ball(p, 11, rubber);
    ball(p, 8, orange);
  }
  if (id === "medicine-ball-slam") {
    const drop = peak(0.32, 0.45) - peak(0.49, 0.66);
    ball(mix(add(mid, 0, -6), [61, 13, 0], drop), 13, orange);
  }
  if (family === "rollout") {
    across(mid, 20);
    plate(mid, 11);
  }
  if (pullup || hanging || id === "inverted-row") {
    across(mid, 61, 2.7, white);
    if (id === "neutral-grip-pull-ups") for (const h of hands) rod(add(h, -12), add(h, 12), 2);
  }
  if (id === "weighted-pull-ups") {
    rod(H, add(H, 0, -33), 1.4);
    plate(add(H, 0, -32), 14);
  }
  if (id === "pin-press") {
    for (const s of sides) {
      post(-45, 98, s * 47);
      rod([-74, 83, s * 47], [-22, 83, s * 47], 2);
    }
  }
  if (legs) {
    const foot = add(
      sledAnkle,
      10 + (id === "pendulum-calf" ? 4 * q : 0),
      9 + (id === "pendulum-calf" ? 4 * q : 0)
    );
    block(add(foot, -20, 20), add(foot, 20, -20), 4, 33);
    for (const s of sides) {
      rod([14, 53, s * 35], [100, 139, s * 35], 2.2, steel);
      plate(add(foot, 0, 0, s * 36), 15);
    }
  }
  if (sled) {
    const x = forward ? 117 : 144;
    block([x - 25, 5, 0], [x + 25, 5, 0], 4, 33, rubber);
    for (const s of sides) {
      post(x - 20, 114, s * 27);
      if (!forward) line(hands[s === 1 ? 1 : 0], [x - 20, 24, s * 27]);
    }
    for (let i = 0; i < 3; i++) plate([x, 13 + 6 * i, 0], 19, [0, 1, 0]);
  }
  return { parts, H, S, shoulders, hands, elbows, knees, feet };
}
