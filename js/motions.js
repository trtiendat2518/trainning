import { mix } from './rig.js';

// Tay tính theo đầu: [trước, lên, sang phải]. Chân: [trước, sang phải, góc xoay, nhấc gót, nhấc chân].
export const GUARD = {
  pelvis: [0, 0.835, 0], yaw: 42, twist: 42, lean: 4, side: 0, turn: 0,
  head: [0.03, -0.025, 0], headYaw: 6, headPitch: 0, kneeUp: 0, world: 0,
  leadFoot: [0.31, -0.14, 28, 0, 0], rearFoot: [-0.24, 0.18, 52, 20, 0],
  leadHand: [0.25, -0.12, -0.1], rearHand: [0.115, -0.13, 0.085],
  leadPole: [-0.1, -1, -0.25], rearPole: [-0.1, -1, 0.3],
  leadRoll: 0, rearRoll: 0,
  leadShoulder: [0, 0], rearShoulder: [0, 0],
};
const G = (patch) => ({ ...GUARD, ...patch });

const JAB = G({
  pelvis: [0.045, 0.83, -0.01], yaw: 48, twist: 64, lean: 5, head: [0.02, -0.045, 0.005],
  rearFoot: [-0.24, 0.18, 52, 30, 0],
  leadHand: [0.72, -0.055, -0.045], leadPole: [0, -1, -0.45], leadRoll: 1, leadShoulder: [0.065, 0.05],
});
const CROSS = G({
  pelvis: [0.075, 0.825, -0.02], yaw: 2, twist: -24, lean: 6, head: [0.02, -0.045, -0.01], headYaw: 2,
  rearFoot: [-0.24, 0.18, 14, 50, 0],
  rearHand: [0.76, -0.055, 0.0], rearPole: [0, -1, 0.45], rearRoll: 1, rearShoulder: [0.065, 0.05],
  leadHand: [0.165, -0.12, -0.09],
});
const LH_LOAD = G({
  yaw: 32, twist: 24, pelvis: [0.03, 0.815, -0.03],
  leadHand: [0.24, -0.09, -0.2], leadPole: [-0.3, -0.25, -1],
});
const LH_HIT = G({
  pelvis: [0.03, 0.825, -0.01], yaw: 78, twist: 98, headYaw: 8,
  leadFoot: [0.31, -0.14, 66, 34, 0],
  leadHand: [0.46, -0.06, 0.03], leadPole: [-0.35, 0.12, -1], leadShoulder: [0.05, 0.03],
});
const LH_ARC = { ...mix(LH_LOAD, LH_HIT, 0.5), leadHand: [0.44, -0.065, -0.24], leadPole: [-0.3, 0.05, -1] };
const RH_LOAD = G({
  yaw: 48, twist: 54, pelvis: [-0.03, 0.815, 0.03],
  rearHand: [0.13, -0.09, 0.2], rearPole: [-0.3, -0.25, 1],
});
const RH_HIT = G({
  pelvis: [0.06, 0.825, -0.01], yaw: 0, twist: -34, headYaw: 2,
  rearFoot: [-0.24, 0.18, 10, 50, 0],
  rearHand: [0.45, -0.06, -0.04], rearPole: [-0.35, 0.12, 1], rearShoulder: [0.05, 0.03],
  leadHand: [0.165, -0.12, -0.09],
});
const RH_ARC = { ...mix(RH_LOAD, RH_HIT, 0.5), rearHand: [0.36, -0.065, 0.3], rearPole: [-0.3, 0.05, 1] };
const LU_LOAD = G({
  pelvis: [0.02, 0.77, -0.05], yaw: 34, twist: 26, side: -7, lean: 7,
  leadHand: [0.24, -0.33, -0.12], leadRoll: -0.8,
});
const LU_HIT = G({
  pelvis: [0.05, 0.86, -0.01], yaw: 58, twist: 70, lean: 2,
  leadFoot: [0.31, -0.14, 40, 15, 0],
  leadHand: [0.4, -0.06, -0.03], leadPole: [-0.15, -1, -0.1], leadRoll: -1, leadShoulder: [0.04, 0.05],
});
const RU_LOAD = G({
  pelvis: [-0.02, 0.77, 0.05], yaw: 48, twist: 52, side: 7, lean: 7,
  rearHand: [0.2, -0.33, 0.13], rearRoll: -0.8,
});
const RU_HIT = G({
  pelvis: [0.07, 0.86, -0.01], yaw: 6, twist: -18, lean: 2,
  rearFoot: [-0.24, 0.18, 14, 50, 0],
  rearHand: [0.41, -0.06, 0.0], rearPole: [-0.15, -1, 0.1], rearRoll: -1, rearShoulder: [0.04, 0.05],
  leadHand: [0.165, -0.12, -0.09],
});

const SLIP_OUT = G({ pelvis: [0, 0.79, 0.05], side: 15, yaw: 50, twist: 62, lean: 9, rearFoot: [-0.24, 0.18, 52, 12, 0] });
const SLIP_IN = G({ pelvis: [0.05, 0.79, -0.05], side: -15, yaw: 28, twist: 14, lean: 9, rearFoot: [-0.24, 0.18, 40, 34, 0] });
const ROLL_LOW = G({ pelvis: [0.02, 0.62, 0], lean: 13, yaw: 40, twist: 38, rearFoot: [-0.24, 0.18, 46, 36, 0] });
const BLOCK = G({
  pelvis: [-0.01, 0.8, 0], twist: 52, lean: 7, head: [0.03, -0.045, 0],
  leadHand: [0.03, 0.0, -0.125], leadPole: [1, -0.6, -0.5], leadShoulder: [0.05, 0.02], rearHand: [0.12, -0.09, 0.07],
});
const PARRY = G({ twist: 34, rearHand: [0.25, -0.05, -0.03], rearPole: [-0.1, -1, 0.45], rearRoll: 0.4 });

const move = (dx, dz, pose = GUARD, { lead = 1, rear = 1, liftLead = 0, liftRear = 0 } = {}) => ({
  ...pose,
  pelvis: [pose.pelvis[0] + (dx * (lead + rear)) / 2, pose.pelvis[1], pose.pelvis[2] + (dz * (lead + rear)) / 2],
  leadFoot: [pose.leadFoot[0] + dx * lead, pose.leadFoot[1] + dz * lead, pose.leadFoot[2], pose.leadFoot[3], liftLead],
  rearFoot: [pose.rearFoot[0] + dx * rear, pose.rearFoot[1] + dz * rear, pose.rearFoot[2], pose.rearFoot[3], liftRear],
});

// Mỗi động tác là chuỗi [thời gian đi tới, tư thế, kiểu tăng tốc]. `hit` là mốc chạm.
const ACTIONS = {
  1: { hand: 'lead', keys: [[0.2, JAB, 'strike']], hit: 0, hold: 0.1 },
  2: { hand: 'rear', keys: [[0.24, CROSS, 'strike']], hit: 0, hold: 0.1 },
  3: { hand: 'lead', keys: [[0.16, LH_LOAD], [0.1, LH_ARC], [0.12, LH_HIT, 'out']], hit: 2, hold: 0.1 },
  4: { hand: 'rear', keys: [[0.16, RH_LOAD], [0.12, RH_ARC], [0.12, RH_HIT, 'out']], hit: 2, hold: 0.1 },
  5: { hand: 'lead', keys: [[0.2, LU_LOAD], [0.2, LU_HIT, 'strike']], hit: 1, hold: 0.1 },
  6: { hand: 'rear', keys: [[0.2, RU_LOAD], [0.22, RU_HIT, 'strike']], hit: 1, hold: 0.1 },
  slipOut: { keys: [[0.24, SLIP_OUT]], hit: 0, hold: 0.22, threat: 'straight' },
  slipIn: { keys: [[0.24, SLIP_IN]], hit: 0, hold: 0.22, threat: 'straight' },
  roll: { keys: [[0.24, SLIP_OUT], [0.26, ROLL_LOW], [0.26, SLIP_IN]], hit: 1, hold: 0.12, threat: 'hook' },
  block: { keys: [[0.2, BLOCK]], hit: 0, hold: 0.3, threat: 'side' },
  parry: { keys: [[0.2, PARRY]], hit: 0, hold: 0.16, threat: 'parried' },
  pivot: { keys: [[0.16, G({ pelvis: [0.07, 0.82, -0.02], leadFoot: [0.31, -0.14, 28, 14, 0] })], [0.4, G({ turn: 62, rearFoot: [-0.24, 0.18, 52, 30, 0.03] })], [0.12, G({ turn: 62 })]], hit: 2, hold: 0.5 },
  unpivot: { keys: [[0.5, G({ turn: 0 })]], hit: 0, hold: 0.1 },
  in: { keys: [[0.2, move(0.2, 0, GUARD, { rear: 0 })], [0.2, move(0.2, 0)]], hit: 1, hold: 0.25 },
  out: { keys: [[0.2, move(0.2, 0, GUARD, { rear: 0 })], [0.2, GUARD]], hit: 1, hold: 0.25 },
  left: { keys: [[0.2, move(0, -0.2, GUARD, { rear: 0 })], [0.2, move(0, -0.2)]], hit: 1, hold: 0.25 },
  right: { keys: [[0.2, move(0, -0.2, GUARD, { rear: 0 })], [0.2, GUARD]], hit: 1, hold: 0.25 },
};

const THREATS = {
  straight: [[1.2, 1.46, 0.02], [0.14, 1.5, 0]],
  parried: [[1.2, 1.46, 0.02], [0.42, 1.47, -0.1]],
  hook: [[0.55, 1.48, 0.62], [0.12, 1.47, -0.45]],
  side: [[0.5, 1.5, -0.75], [0.1, 1.52, -0.31]],
};

const GAPS = { lead: 'leadHand', rear: 'rearHand' };

/** Ghép các đòn thành một chuyển động liền mạch. gap: thời gian nghỉ giữa các động tác. */
export function compose(list, { rest = 0.6, tail = 0.7, gap = 0, pace = 1 } = {}) {
  const frames = [{ t: 0, pose: GUARD }, { t: rest, pose: GUARD }];
  const marks = [];
  const reach = [];
  const threats = [];
  let t = rest;
  let prev = null;
  let at = GUARD;
  const push = (dt, pose, ease) => { t += dt / pace; frames.push({ t, pose, ease }); };
  for (const name of list) {
    const a = ACTIONS[name];
    // Hai đòn liên tiếp cùng một tay thì phải thu tay về trước.
    if (prev?.hand && prev.hand === a.hand) push(0.16, { ...mix(at, GUARD, 0.75), [GAPS[a.hand]]: GUARD[GAPS[a.hand]] });
    if (gap && prev) { push(0.24, neutral(at), 'out'); push(gap, neutral(at)); }
    const from = t;
    let hit = 0;
    a.keys.forEach(([dt, pose, ease], i) => { push(dt, pose, ease); if (i === a.hit) hit = t; });
    at = a.keys.at(-1)[1];
    push(a.hold, at);
    marks.push({ name, from, hit, to: t });
    if (a.hand) reach.push({ hand: a.hand, from, to: hit, hit });
    if (a.threat) threats.push({ from: Math.max(hit - 0.3 / pace, 0), hit, to: hit + 0.24 / pace, path: THREATS[a.threat], arc: a.threat === 'hook' || a.threat === 'side' });
    prev = a;
  }
  push(0.26, GUARD, 'out');
  marks.push({ name: 'guard', from: marks.at(-1)?.to ?? 0, hit: t, to: t });
  push(tail, GUARD);
  return { frames, marks, reach, threats };
}

// Tư thế thủ tại đúng chỗ đang đứng, để không bị kéo chân về vị trí cũ.
function neutral(pose) {
  const dx = pose.leadFoot[0] - GUARD.leadFoot[0];
  const dz = pose.leadFoot[1] - GUARD.leadFoot[1];
  return { ...move(dx, dz), turn: pose.turn };
}

/** Tạo bản sai từ bản đúng: sửa tư thế trong khoảng thời gian cho trước. */
export function alter(motion, windows) {
  const frames = motion.frames.map((f) => {
    const w = windows.find((x) => f.t >= x.from - 1e-6 && f.t <= x.to + 1e-6);
    return w ? { ...f, pose: { ...f.pose, ...(typeof w.patch === 'function' ? w.patch(f.pose) : w.patch) } } : f;
  });
  return { ...motion, frames };
}

// Từ đứng thường vào thế thủ.
const STAND = G({
  pelvis: [-0.02, 0.915, 0], yaw: 0, twist: 0, lean: 1, head: [0.01, 0, 0], headYaw: 0,
  leadFoot: [0.1, -0.11, -6, 0, 0], rearFoot: [0.1, 0.11, 6, 0, 0],
  leadHand: [0.03, -0.73, -0.25], rearHand: [0.03, -0.73, 0.25], leadPole: [-1, 0, -0.3], rearPole: [-1, 0, 0.3],
});
const ARMS_DOWN = { leadHand: [0.1, -0.72, -0.18], rearHand: [0.03, -0.72, 0.2], leadPole: [-1, -0.2, -0.3], rearPole: [-1, -0.2, 0.3] };
export const STANCE = {
  frames: [
    { t: 0, pose: STAND }, { t: 0.8, pose: STAND },
    { t: 1.5, pose: G({ ...ARMS_DOWN, pelvis: [0, 0.895, 0], leadFoot: [0.31, -0.14, 28, 0, 0], rearFoot: [-0.24, 0.18, 52, 0, 0], lean: 1 }) },
    { t: 2.3, pose: G({ ...ARMS_DOWN, pelvis: [0, 0.895, 0], leadFoot: [0.31, -0.14, 28, 0, 0], rearFoot: [-0.24, 0.18, 52, 0, 0], lean: 1 }) },
    { t: 2.8, pose: G({ ...ARMS_DOWN }) }, { t: 3.6, pose: G({ ...ARMS_DOWN }) },
    { t: 4.2, pose: GUARD }, { t: 6.2, pose: GUARD }, { t: 7, pose: STAND },
  ],
  marks: [], reach: [], threats: [],
};
export { STAND, SLIP_OUT, SLIP_IN, ROLL_LOW };
