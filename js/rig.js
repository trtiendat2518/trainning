// Bộ khung xương 3D. Đơn vị mét. x = phía trước, y = lên, z = bên phải võ sĩ.
// Tư thế chỉ khai báo hông, thân, tay, chân; khuỷu và gối được tính ra (IK),
// nên một bộ dữ liệu dùng được cho mọi góc nhìn.

export const BONES = { upperArm: 0.29, foreArm: 0.26, thigh: 0.43, shin: 0.42 };
const SPINE = 0.49;
const NECK = 0.205;
const SHOULDER_HALF = 0.185;
const HIP_HALF = 0.095;

const rad = (d) => (d * Math.PI) / 180;
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => mul(a, 1 / (len(a) || 1));
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const fwd = (deg) => [Math.cos(rad(deg)), 0, Math.sin(rad(deg))];
const right = (deg) => [-Math.sin(rad(deg)), 0, Math.cos(rad(deg))];

/** Khớp giữa của chi hai đoạn. Đích quá xa thì chi duỗi gần hết, không dài ra. */
export function solveIK(root, target, l1, l2, pole) {
  const to = sub(target, root);
  const dir = norm(to);
  const d = Math.min(Math.max(len(to), Math.abs(l1 - l2) + 0.02), (l1 + l2) * 0.992);
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(l1 * l1 - x * x, 0));
  const side = norm(sub(pole, mul(dir, dot(pole, dir))));
  return { mid: add(add(root, mul(dir, x)), mul(side, h)), end: add(root, mul(dir, d)) };
}

/** Trộn hai tư thế có cùng cấu trúc (số hoặc mảng số). */
export function mix(a, b, k) {
  if (typeof a === 'number') return a + (b - a) * k;
  if (Array.isArray(a)) return a.map((v, i) => mix(v, b[i], k));
  const out = {};
  for (const key of Object.keys(a)) out[key] = mix(a[key], b[key], k);
  return out;
}

const EASE = {
  smooth: (k) => k * k * (3 - 2 * k),
  // Đòn đánh tăng tốc dần tới lúc chạm.
  strike: (k) => k ** 1.7,
  out: (k) => 1 - (1 - k) ** 1.8,
};

/** frames: [{ t, pose, ease }], ease áp dụng cho đoạn đi TỚI frame đó. */
export function poseAt(frames, t) {
  const last = frames[frames.length - 1];
  if (t <= frames[0].t) return frames[0].pose;
  if (t >= last.t) return last.pose;
  const i = frames.findIndex((f) => f.t > t);
  const a = frames[i - 1];
  const b = frames[i];
  const ease = EASE[b.ease] || EASE.smooth;
  return mix(a.pose, b.pose, ease((t - a.t) / (b.t - a.t)));
}

function foot([x, z, yaw, heel, lift = 0]) {
  const d = fwd(yaw);
  const c = Math.cos(rad(heel));
  const s = Math.sin(rad(heel));
  const ball = [x, 0.035 + lift, z];
  // Gót nhấc lên bằng cách xoay quanh ức bàn chân, ức bàn chân luôn chạm sàn.
  const turn = (b, h) => add(ball, add(mul(d, -b * c + h * s), [0, b * s + h * c, 0]));
  return { ball, toe: add(ball, mul(d, 0.075)), heel: turn(0.16, 0), ankle: turn(0.125, 0.06), dir: d, ground: [x, 0, z] };
}

function fist(elbow, wrist, roll, inner) {
  const dir = norm(sub(wrist, elbow));
  const up = norm(sub([-0.05, 1, 0], mul(dir, dot([-0.05, 1, 0], dir))));
  // roll 0: ngón cái hướng lên. roll 1: úp nắm đấm, ngón cái quay vào trong.
  let side = cross(dir, up);
  if (dot(side, [0, 0, inner]) < 0) side = mul(side, -1);
  const a = rad(90 * roll);
  const thumb = add(mul(up, Math.cos(a)), mul(side, Math.sin(a)));
  return {
    dir,
    glove: add(wrist, mul(dir, 0.055)),
    knuckle: add(wrist, mul(dir, 0.1)),
    thumb: add(add(wrist, mul(dir, 0.055)), mul(thumb, 0.05)),
  };
}

export function skeleton(p) {
  const hip = p.pelvis;
  const spine = norm([Math.sin(rad(p.lean)), Math.cos(rad(p.lean)), Math.sin(rad(p.side))]);
  const chest = add(hip, mul(spine, SPINE));
  const head = add(add(chest, mul(spine, NECK)), p.head);
  const hr = right(p.yaw);
  const sr = right(p.twist);
  const sf = norm(cross(spine, sr));
  // Mặt cúi hoặc ngửa theo headPitch, tính từ hướng nhìn ngang.
  const flat = fwd(p.headYaw);
  const pitch = rad(p.headPitch || 0);
  const face = add(mul(flat, Math.cos(pitch)), [0, -Math.sin(pitch), 0]);
  const headUp = add(mul(flat, Math.sin(pitch)), [0, Math.cos(pitch), 0]);

  const side = (sign, footSpec, hand, pole, roll, sh) => {
    const hipJ = add(hip, mul(hr, sign * HIP_HALF));
    const ft = foot(footSpec);
    const leg = solveIK(hipJ, ft.ankle, BONES.thigh, BONES.shin, add(add(ft.dir, mul(hr, sign * 0.25)), [0, p.kneeUp || 0, 0]));
    const shoulder = add(add(chest, mul(sr, sign * SHOULDER_HALF)), add(mul(sf, sh[1]), [0, sh[0], 0]));
    const arm = solveIK(shoulder, p.world ? hand : add(head, hand), BONES.upperArm, BONES.foreArm, pole);
    return {
      hip: hipJ, knee: leg.mid, ankle: leg.end, foot: ft,
      shoulder, elbow: arm.mid, wrist: arm.end, ...fist(arm.mid, arm.end, roll, -sign),
    };
  };

  const out = {
    hip, chest, head, spine,
    waist: add(hip, mul(spine, SPINE * 0.42)),
    face, headUp,
    chestDir: sf,
    lead: side(-1, p.leadFoot, p.leadHand, p.leadPole, p.leadRoll, p.leadShoulder),
    rear: side(1, p.rearFoot, p.rearHand, p.rearPole, p.rearRoll, p.rearShoulder),
  };
  return p.turn ? spin(out, p.turn, out.lead.foot.ground) : out;
}

const DIRECTIONS = new Set(['dir', 'face', 'headUp', 'spine', 'chestDir']);

/** Xoay cả người quanh trục đứng qua chân trước (dùng cho pivot). */
function spin(node, deg, center, key) {
  if (Array.isArray(node)) {
    const c = Math.cos(rad(deg));
    const s = Math.sin(rad(deg));
    const o = DIRECTIONS.has(key) ? [0, 0, 0] : center;
    const x = node[0] - o[0];
    const z = node[2] - o[2];
    return [o[0] + x * c - z * s, node[1], o[2] + x * s + z * c];
  }
  const out = {};
  for (const k of Object.keys(node)) out[k] = spin(node[k], deg, center, k);
  return out;
}

/** Lật trái/phải cho người thuận tay trái. */
export function mirror(node) {
  if (Array.isArray(node)) return [node[0], node[1], -node[2]];
  const out = {};
  for (const k of Object.keys(node)) out[k] = mirror(node[k]);
  return out;
}
