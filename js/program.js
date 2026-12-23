import { ORDER } from './lessons.js';

// Mỗi tuần 5 buổi theo thứ tự này. Gợi ý lịch: T2, T3, T4, T6, T7.
export const WEEKS = 12;
export const SLOTS = ['box', 'run', 'box', 'box', 'run'];
export const DAYS = ['T2', 'T3', 'T4', 'T6', 'T7'];

const LESSON_PLAN = [
  [['stance', 'footwork'], ['jab'], ['footwork', 'jab']],
  [['cross'], ['one-two'], ['jab', 'one-two']],
  [['lead-hook'], ['one-two', 'lead-hook'], ['rear-hook']],
  [['one-two-three'], ['rear-hook'], ['one-two-three']],
  [['lead-uppercut'], ['rear-uppercut'], ['lead-uppercut', 'rear-uppercut']],
  [['block'], ['one-two-three'], ['block']],
  [['slip'], ['one-two', 'slip'], ['slip']],
  [['roll'], ['roll'], ['slip', 'roll']],
  [['pivot'], ['pivot'], ['roll', 'pivot']],
  [['counter'], ['counter'], ['pivot', 'counter']],
  [['shadow'], ['shadow'], ['counter', 'shadow']],
  [['shadow'], ['counter'], ['shadow']],
];

const ROUNDS = [[4, 2], [4, 2], [5, 2], [5, 2], [6, 2], [6, 2], [6, 3], [6, 3], [7, 3], [7, 3], [8, 3], [8, 3]];

// run/walk tính bằng phút. run 0 là chỉ đi nhanh, walk 0 là chạy liền.
const I = (run, walk, times) => ({ run, walk, times });
const RUNS = [
  [I(0, 20, 1), I(0, 25, 1)],
  [I(0, 25, 1), I(1, 2, 6)],
  [I(1, 2, 7), I(1, 2, 8)],
  [I(1, 2, 8), I(1, 2, 9)],
  [I(2, 2, 5), I(2, 2, 6)],
  [I(2, 2, 6), I(2, 2, 7)],
  [I(3, 1.5, 5), I(3, 1.5, 6)],
  [I(3, 1.5, 6), I(3, 1.5, 6)],
  [I(5, 1, 4), I(5, 1, 4)],
  [I(5, 1, 4), I(5, 1, 5)],
  [I(20, 0, 1), I(22, 0, 1)],
  [I(25, 0, 1), I(30, 0, 1)],
];

const seen = new Set();
const PROGRAM = [];
for (let w = 0; w < WEEKS; w++) {
  let b = 0;
  let r = 0;
  SLOTS.forEach((type, i) => {
    const s = { week: w + 1, index: i, type };
    if (type === 'box') {
      const ids = LESSON_PLAN[w][b];
      s.lessons = ids.map((id) => ({ id, isNew: !seen.has(id) }));
      ids.forEach((id) => seen.add(id));
      s.known = ORDER.filter((id) => seen.has(id));
      [s.rounds, s.work] = ROUNDS[w];
      s.strength = strength(w, b);
      b += 1;
    } else {
      s.run = RUNS[w][r];
      r += 1;
    }
    PROGRAM.push(s);
  });
}

function strength(w, b) {
  const sets = w < 4 ? 2 : 3;
  const up = Math.min(Math.floor(w / 2), 4);
  const rep = (id, n) => ({ id, sets, reps: n });
  const hold = { id: 'plank', sets, secs: 20 + up * 5 };
  return b % 2 ? [rep('lunge', 6 + up), rep('pushup', 5 + up), rep('bridge', 10 + up)] : [rep('squat', 10 + up), rep('pushup', 5 + up), hold];
}

export const TOTAL = PROGRAM.length;
export const sessionAt = (pos) => PROGRAM[Math.min(Math.max(pos, 0), TOTAL - 1)];
export const WARMUP = ['jog', 'arms', 'twist', 'hips', 'jack'];
export const STRETCH = ['shoulderStretch', 'quadStretch', 'hamStretch', 'calfStretch'];

const num = (n) => String(n).replace('.', ',');
export function runLabel({ run, walk, times }) {
  if (!run) return `Đi nhanh ${walk} phút`;
  if (!walk) return `Chạy chậm liền ${run} phút`;
  return `Chạy ${num(run)} phút, đi ${num(walk)} phút, lặp ${times} lần`;
}
