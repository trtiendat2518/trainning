import { STAND } from './motions.js';

// Động tác khởi động, thể lực, giãn cơ, đi và chạy. Tay để trần, không găng.
const S = (patch) => ({ ...STAND, leadFoot: [0.1, -0.11, -6, 0, 0], rearFoot: [0.1, 0.11, 6, 0, 0], ...patch });
const loop = (steps) => {
  let t = 0;
  const frames = [{ t: 0, pose: steps[0][1] }];
  for (const [dt, pose, ease] of steps.slice(1)) { t += dt; frames.push({ t, pose, ease }); }
  t += steps[0][0];
  frames.push({ t, pose: steps[0][1] });
  return frames;
};
const STANDING = { focus: [0.05, 0.98, 0], w: 1.5, h: 2.05 };
const FLOOR = { focus: [-0.05, 0.42, 0], w: 2.15, h: 1.3 };

// Đi và chạy tại chỗ: chân chạm đất đưa ra trước, đẩy về sau.
const stride = (reach, lift, { y, lean, arm, bounce, dt }) => {
  const at = (k) => {
    const s = Math.sin(k * Math.PI * 2);
    const c = Math.cos(k * Math.PI * 2);
    const leg = (sn, cs, z) => [0.1 + sn * reach, z, 0, sn < 0 ? -sn * 38 : 0, Math.max(cs, 0) * lift];
    return S({
      pelvis: [0, y + Math.abs(c) * bounce, 0], lean, yaw: s * -8, twist: s * 12,
      leadFoot: leg(s, c, -0.08), rearFoot: leg(-s, -c, 0.08),
      ...arm(s),
    });
  };
  return loop(Array.from({ length: 12 }, (_, i) => [dt, at(i / 12)]));
};
const walkArms = (s) => ({ leadHand: [0.06 - s * 0.24, -0.68 + Math.abs(s) * 0.03, -0.24], rearHand: [0.06 + s * 0.24, -0.68 + Math.abs(s) * 0.03, 0.24] });
const runArms = (s) => ({
  leadHand: [0.2 - s * 0.2, -0.38 - s * 0.1, -0.2], rearHand: [0.2 + s * 0.2, -0.38 + s * 0.1, 0.2],
  leadPole: [-1, -0.5, -0.2], rearPole: [-1, -0.5, 0.2],
});

const circle = (n, make, dt) => loop(Array.from({ length: n }, (_, i) => [dt, make((i / n) * Math.PI * 2)]));

const SQUAT = S({
  pelvis: [-0.24, 0.52, 0], lean: 36, headPitch: 6,
  leadFoot: [0.08, -0.19, -18, 0, 0], rearFoot: [0.08, 0.19, 18, 0, 0],
  leadHand: [0.36, -0.16, -0.08], rearHand: [0.36, -0.16, 0.08], leadPole: [0, -1, -0.6], rearPole: [0, -1, 0.6],
});
const SQUAT_UP = S({
  leadFoot: [0.08, -0.19, -18, 0, 0], rearFoot: [0.08, 0.19, 18, 0, 0],
  leadHand: [0.28, -0.3, -0.06], rearHand: [0.28, -0.3, 0.06], leadPole: [0, -1, -0.6], rearPole: [0, -1, 0.6], pelvis: [0, 0.9, 0],
});
const FLAT = {
  world: 1, headPitch: 62, head: [0, 0, 0], yaw: 0, twist: 0, headYaw: 0,
  leadFoot: [-0.8, -0.09, 0, 68, 0], rearFoot: [-0.8, 0.09, 0, 68, 0],
};
const HANDS = { leadHand: [0.5, 0.07, -0.27], rearHand: [0.5, 0.07, 0.27], leadPole: [-1, 0.2, -0.6], rearPole: [-1, 0.2, 0.6] };
const PUSH_UP = S({ ...FLAT, ...HANDS, pelvis: [0.02, 0.42, 0], lean: 73 });
const PUSH_DOWN = S({ ...FLAT, ...HANDS, pelvis: [0.02, 0.2, 0], lean: 88 });
const KNEES = { leadFoot: [-0.7, -0.09, 0, 80, 0.03], rearFoot: [-0.7, 0.09, 0, 80, 0.03] };
const KPUSH_UP = S({ ...FLAT, ...HANDS, ...KNEES, pelvis: [-0.02, 0.37, 0], lean: 69 });
const KPUSH_DOWN = S({ ...FLAT, ...HANDS, ...KNEES, pelvis: [0.0, 0.21, 0], lean: 87 });
const PLANK = S({
  ...FLAT, pelvis: [0.0, 0.29, 0], lean: 85, headPitch: 70,
  leadHand: [0.72, 0.06, -0.12], rearHand: [0.72, 0.06, 0.12], leadPole: [-0.2, -1, -0.2], rearPole: [-0.2, -1, 0.2],
});
const KPLANK = { ...PLANK, ...KNEES, pelvis: [-0.02, 0.27, 0], lean: 84 };
const BACK = {
  world: 1, headPitch: -88, kneeUp: 1, yaw: 0, twist: 0,
  leadFoot: [0.44, -0.12, 0, 0, 0], rearFoot: [0.44, 0.12, 0, 0, 0],
  leadHand: [-0.05, 0.06, -0.3], rearHand: [-0.05, 0.06, 0.3], leadPole: [0, 0.2, -1], rearPole: [0, 0.2, 1],
};
const BRIDGE_DOWN = S({ ...BACK, pelvis: [0, 0.13, 0], lean: -90 });
const BRIDGE_UP = S({ ...BACK, pelvis: [0.02, 0.35, 0], lean: -116, head: [0, 0.07, 0] });
const LUNGE = S({
  pelvis: [0.02, 0.56, 0], lean: 3, leadFoot: [0.5, -0.1, 0, 0, 0], rearFoot: [-0.42, 0.1, 0, 62, 0],
  leadHand: [0.12, -0.52, -0.2], rearHand: [0.12, -0.52, 0.2], leadPole: [-1, -0.2, -0.8], rearPole: [-1, -0.2, 0.8],
});
const LUNGE_UP = { ...LUNGE, pelvis: [0.02, 0.82, 0], rearFoot: [-0.42, 0.1, 0, 40, 0], leadFoot: [0.5, -0.1, 0, 0, 0] };
const JACK_OUT = S({
  leadFoot: [0.08, -0.34, -14, 8, 0], rearFoot: [0.08, 0.34, 14, 8, 0], pelvis: [0, 0.855, 0],
  leadHand: [0.03, 0.33, -0.22], rearHand: [0.03, 0.33, 0.22], leadPole: [0.1, 0, -1], rearPole: [0.1, 0, 1],
});

const m = (frames, camera = STANDING, view = 'side') => ({ frames, camera, view, bare: true });

export const MOVES = {
  jog: {
    name: 'Chạy tại chỗ', motion: m(stride(0.05, 0.2, { y: 0.89, lean: 3, arm: runArms, bounce: 0.02, dt: 0.055 })),
    cue: 'Chạy nhẹ bằng nửa trước bàn chân, vai thả lỏng', how: 'Nhấc chân vừa phải, tay gập vuông đánh theo nhịp.',
  },
  arms: {
    name: 'Xoay vai', motion: m(circle(12, (a) => S({
      leadHand: [Math.sin(a) * 0.5, -0.2 - Math.cos(a) * 0.5, -0.26], rearHand: [Math.sin(a) * 0.5, -0.2 - Math.cos(a) * 0.5, 0.26],
      leadPole: [-0.4, 0, -1], rearPole: [-0.4, 0, 1],
    }), 0.15), { focus: [0.05, 1.1, 0], w: 1.6, h: 2.35 }),
    cue: 'Vẽ vòng tròn lớn bằng cả cánh tay', how: 'Tay thẳng, xoay chậm từ dưới ra trước lên cao. Nửa sau đổi chiều.',
  },
  hips: {
    name: 'Xoay hông', motion: m(circle(12, (a) => S({
      pelvis: [Math.cos(a) * 0.09, 0.89, Math.sin(a) * 0.09], lean: -Math.cos(a) * 9, side: -Math.sin(a) * 9,
      leadFoot: [0.08, -0.17, -8, 0, 0], rearFoot: [0.08, 0.17, 8, 0, 0],
      leadHand: [0.05, -0.62, -0.17], rearHand: [0.05, -0.62, 0.17], leadPole: [-0.3, 0, -1], rearPole: [-0.3, 0, 1],
    }), 0.16), STANDING, 'front'),
    cue: 'Hai tay chống hông, xoay vòng rộng', how: 'Chân đứng yên rộng bằng vai, chỉ hông di chuyển.',
  },
  twist: {
    name: 'Xoay thân', motion: m(loop([-55, 0, 55, 0].map((tw) => [0.42, S({
      twist: tw, yaw: tw * 0.35, headYaw: tw * 0.7, leadFoot: [0.08, -0.17, -8, 0, 0], rearFoot: [0.08, 0.17, 8, 0, 0], pelvis: [0, 0.89, 0],
      leadHand: [0.2, -0.24, -0.05], rearHand: [0.2, -0.24, 0.05], leadPole: [0, -0.2, -1], rearPole: [0, -0.2, 1],
    })])), STANDING, 'front'),
    cue: 'Xoay vai sang hai bên, mắt nhìn theo', how: 'Tay để trước ngực, gối hơi chùng, xoay từ từ.',
  },
  jack: {
    name: 'Bật nhảy dang tay', motion: m(loop([[0.38, S({})], [0.38, JACK_OUT], [0.08, JACK_OUT]]), { focus: [0.05, 1.08, 0], w: 1.7, h: 2.3 }, 'front'),
    cue: 'Bật dang chân, hai tay đưa lên cao', how: 'Tiếp đất nhẹ bằng nửa trước bàn chân. Đau gối thì bước sang ngang thay vì nhảy.',
  },
  squat: {
    name: 'Squat', motion: m(loop([[0.9, SQUAT_UP], [1.2, SQUAT], [0.25, SQUAT], [0.9, SQUAT_UP]])),
    cue: 'Đẩy hông ra sau như ngồi xuống ghế', how: 'Chân rộng bằng vai, gót không nhấc, gối đi cùng hướng mũi chân. Xuống tới mức còn thoải mái.',
  },
  pushup: {
    name: 'Chống đẩy', motion: m(loop([[0.4, PUSH_UP], [1.2, PUSH_DOWN], [0.15, PUSH_DOWN], [0.9, PUSH_UP]]), FLOOR),
    cue: 'Người thẳng một đường, khuỷu chếch ra sau', how: 'Hai tay rộng hơn vai một chút. Hạ ngực gần sàn rồi đẩy lên, bụng siết.', easy: 'kneePushup',
  },
  kneePushup: {
    name: 'Chống đẩy quỳ gối', motion: m(loop([[0.4, KPUSH_UP], [1.2, KPUSH_DOWN], [0.15, KPUSH_DOWN], [0.9, KPUSH_UP]]), FLOOR),
    cue: 'Từ gối đến đầu thẳng một đường', how: 'Quỳ trên khăn hoặc thảm. Hạ ngực gần sàn rồi đẩy lên, không võng lưng.',
  },
  plank: {
    name: 'Plank', motion: m(loop([[1.4, PLANK], [1.4, { ...PLANK, pelvis: [0, 0.298, 0] }]]), FLOOR),
    cue: 'Siết bụng và mông, đừng nín thở', how: 'Chống hai cẳng tay, khuỷu ngay dưới vai. Lưng thẳng, hông không võng.', easy: 'kneePlank', hold: true,
  },
  kneePlank: {
    name: 'Plank quỳ gối', motion: m(loop([[1.4, KPLANK], [1.4, { ...KPLANK, pelvis: [-0.02, 0.278, 0] }]]), FLOOR),
    cue: 'Siết bụng và mông, đừng nín thở', how: 'Chống cẳng tay và gối. Từ gối đến đầu thẳng một đường.', hold: true,
  },
  bridge: {
    name: 'Nâng hông', motion: m(loop([[0.5, BRIDGE_DOWN], [1, BRIDGE_UP], [0.5, BRIDGE_UP], [1, BRIDGE_DOWN]]), FLOOR),
    cue: 'Đẩy hông lên, siết mông ở trên cao', how: 'Nằm ngửa, gập gối, hai bàn chân đặt sát sàn. Nâng tới khi vai, hông, gối thẳng hàng.',
  },
  lunge: {
    name: 'Chùng chân', motion: m(loop([[0.5, LUNGE_UP], [1.1, LUNGE], [0.2, LUNGE], [0.9, LUNGE_UP]])), sides: true,
    cue: 'Hạ thẳng người xuống, gối trước không đổ vào trong', how: 'Một chân trước một chân sau. Hạ tới khi hai gối gần vuông góc rồi đẩy lên.',
  },
  shoulderStretch: {
    name: 'Kéo vai', sides: true, hold: true, motion: m(loop([[1.5, null], [1.5, null]].map(([d], i) => [d, S({
      leadHand: [0.2 + i * 0.01, -0.22, 0.24], leadPole: [0.6, -0.1, -1], rearHand: [0.27 + i * 0.01, -0.22, 0.02], rearPole: [0.4, -1, 0.5],
    })])), { focus: [0.05, 1.05, 0], w: 1.2, h: 1.7 }, 'front'),
    cue: 'Kéo tay ngang ngực, vai hạ thấp', how: 'Một tay vắt ngang ngực, tay kia ép nhẹ vào. Căng nhẹ, không đau.',
  },
  quadStretch: {
    name: 'Kéo đùi trước', sides: true, hold: true, motion: m(loop([0, 1].map((i) => [1.5, S({
      pelvis: [0.02, 0.92, 0.0], rearFoot: [-0.3, 0.11, 0, 128, 0.52 + i * 0.012], rearHand: [-0.2, -0.76, 0.22], rearPole: [-1, 0.2, 0.4],
      leadHand: [0.42, -0.2, -0.24], leadPole: [0, -1, -0.4],
    })]))),
    cue: 'Kéo gót về phía mông, hai gối sát nhau', how: 'Đứng một chân, có thể vịn tường. Người thẳng, không ưỡn lưng.',
  },
  hamStretch: {
    name: 'Gập người', hold: true, motion: m(loop([0, 1].map((i) => [1.6, S({
      pelvis: [-0.12, 0.9, 0], lean: 100 + i * 3, headPitch: 90, leadHand: [0.0, -0.34, -0.14], rearHand: [0.0, -0.34, 0.14], leadPole: [-0.5, 0, -1], rearPole: [-0.5, 0, 1],
    })])), { focus: [0.05, 0.62, 0], w: 1.5, h: 1.5 }),
    cue: 'Thả lỏng đầu và tay, gối hơi chùng', how: 'Gập từ hông, để tay buông xuống. Căng ở mặt sau đùi là đúng.',
  },
  calfStretch: {
    name: 'Kéo bắp chân', sides: true, hold: true, motion: m(loop([0, 1].map((i) => [1.5, S({
      pelvis: [0.02 + i * 0.012, 0.8, 0], lean: 14, leadFoot: [0.36, -0.1, 0, 0, 0], rearFoot: [-0.31, 0.1, 0, 0, 0],
      leadHand: [0.44, -0.12, -0.17], rearHand: [0.44, -0.12, 0.17], leadPole: [0, -1, -0.4], rearPole: [0, -1, 0.4],
    })])), { focus: [0.1, 0.98, 0], w: 1.6, h: 2.05 }),
    cue: 'Chân sau thẳng, gót ép xuống sàn', how: 'Hai tay chống tường, chân sau duỗi thẳng. Đẩy hông ra trước tới khi bắp chân căng.',
  },
  walk: {
    name: 'Đi nhanh', motion: m(stride(0.26, 0.07, { y: 0.86, lean: 4, arm: walkArms, bounce: 0.02, dt: 0.085 })),
    cue: 'Bước nhanh, tay đánh theo nhịp', how: 'Gót chạm trước rồi lăn tới mũi. Lưng thẳng, mắt nhìn xa. Vẫn nói chuyện được là vừa sức.',
  },
  run: {
    name: 'Chạy chậm', motion: m(stride(0.27, 0.24, { y: 0.835, lean: 8, arm: runArms, bounce: 0.035, dt: 0.058 })),
    cue: 'Bước ngắn, tiếp đất nhẹ', how: 'Bàn chân rơi gần dưới người, không vươn ra xa. Tay gập vuông, vai thả lỏng. Nói được câu ngắn là vừa sức.',
  },
};
