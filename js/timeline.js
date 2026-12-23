// Đổi bài tập thành chuỗi đoạn thời gian. Mỗi đoạn có `dur` (giây), `say` đọc lúc bắt đầu,
// và at(e) trả về: hình nào, đang ở đâu, hiện chữ gì.
import { IDLE, callMotion, combosFor } from './lessons.js';
import { MOVES } from './moves.js';
import { WARMUP, STRETCH, runLabel } from './program.js';

const HOLD = 1;
const MOVE = 0.5;
const endOf = (m) => m.frames.at(-1).t;
const loopAt = (m, e) => e % endOf(m);

export const clock = (s) => {
  const n = Math.max(Math.ceil(s - 1e-6), 0);
  return n < 60 ? String(n) : `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
};

const wait = (kind, dur, cue, motion, extra = {}) => ({
  kind, dur, say: cue.split('.')[0], ...extra,
  at: (e) => ({ motion, t: loopAt(motion, e), big: clock(dur - e), cue, sub: extra.sub }),
});

// ---- Bài học ----
function stepRep(L, n, total) {
  const shows = L.steps.map((s) => s.show);
  const end = endOf(L.motion);
  const cycle = HOLD + MOVE;
  return {
    kind: 'work', dur: shows.length * cycle, say: String(n),
    at(e) {
      const i = Math.min(Math.floor(e / cycle), shows.length - 1);
      const k = Math.min(Math.max(e - i * cycle - HOLD, 0) / MOVE, 1);
      const to = i + 1 < shows.length ? shows[i + 1] : end + shows[0];
      return { motion: L.motion, t: (shows[i] + (to - shows[i]) * k) % end, big: `${n}/${total}`, cue: `Bước ${i + 1}: ${L.steps[i].title}` };
    },
  };
}

function flowRep(L, n, total, speed) {
  const end = endOf(L.motion);
  return {
    kind: 'work', dur: end / speed, say: String(n),
    at: (e) => ({ motion: L.motion, t: Math.min(e * speed, end - 1e-6), big: `${n}/${total}`, cue: speed < 0.6 ? 'Chậm' : speed < 0.8 ? 'Vừa' : 'Nhanh' }),
  };
}

/** Một hiệp có gọi hiệu lệnh. gap: số giây nghỉ sau mỗi hiệu lệnh; 0 là không gọi. */
function round(calls, n, total, dur, gap, idle) {
  const plan = [];
  let last = -1;
  for (let at = 2; gap && calls.length && at < dur - 2.5;) {
    // Bước nhảy cố định nên không lặp lại một hiệu lệnh hai lần liền khi có nhiều lựa chọn.
    let i = (last + 1 + ((plan.length * 7 + n * 3) % Math.max(calls.length - 1, 1))) % calls.length;
    if (i === last && calls.length > 1) i = (i + 1) % calls.length;
    last = i;
    const c = callMotion(calls[i]);
    const len = c.to - c.from;
    if (at + len > dur) break;
    plan.push({ at, len, c, text: calls[i].text, say: calls[i].say });
    at += len + gap + ((plan.length * 5) % 3) * 0.4;
  }
  return {
    kind: 'work', dur, bell: true, calls: plan,
    at(e) {
      const c = plan.findLast((x) => x.at <= e);
      const cue = `Hiệp ${n}/${total}`;
      if (c && e - c.at < c.len) {
        return { motion: c.c.motion, t: c.c.from + (e - c.at), big: c.text, cue: `${cue}, còn ${clock(dur - e)}`, call: true, say: c.say, key: c.at };
      }
      return { motion: idle, t: loopAt(idle, e), big: clock(dur - e), cue: gap ? `${cue}: giữ thế thủ, chờ lệnh` : `${cue}: đánh tự do` };
    },
  };
}

export function rounds({ calls, count, work, rest, gap, idle = IDLE.guard }) {
  const out = [wait('ready', 8, 'Vào thế thủ. Giữ gối chùng', idle)];
  for (let n = 1; n <= count; n++) {
    out.push(round(calls, n, count, work, gap, idle));
    if (n < count) out.push(wait('rest', rest, 'Nghỉ. Thả lỏng tay, thở sâu', IDLE.stand, { bell: true }));
  }
  return out;
}

export function drillSegments(L, drill) {
  const p = drill.plan;
  const idle = IDLE[L.idle || 'guard'];
  if (p.type === 'calls') return rounds({ calls: L.calls, count: p.rounds, work: p.work, rest: p.rest, gap: 2.4, idle });
  const out = [wait('ready', 5, 'Chuẩn bị', { frames: [{ t: 0, pose: L.motion.frames[0].pose }, { t: 1, pose: L.motion.frames[0].pose }] })];
  for (let n = 1; n <= p.reps; n++) {
    out.push(p.type === 'steps' ? stepRep(L, n, p.reps)
      : flowRep(L, n, p.reps, p.speeds[Math.floor(((n - 1) / p.reps) * p.speeds.length)]));
  }
  return out;
}

// ---- Khởi động, thể lực, giãn cơ ----
function moveSegments(id, secs) {
  const m = MOVES[id];
  const out = [wait('ready', 8, m.name, m.motion, { sub: m.how })];
  const halves = m.sides ? 2 : 1;
  for (let h = 0; h < halves; h++) {
    if (h) out.push(wait('ready', 4, 'Đổi bên', m.motion, { flip: true }));
    out.push({
      kind: 'work', dur: secs / halves, flip: Boolean(h), beep: true,
      at: (e) => ({ motion: m.motion, t: loopAt(m.motion, e), big: clock(secs / halves - e), cue: m.name, sub: m.cue }),
    });
  }
  return out;
}

function setSegments(x, easy) {
  const m = MOVES[(easy && MOVES[x.id].easy) || x.id];
  const out = [];
  const d = endOf(m.motion);
  for (let s = 1; s <= x.sets; s++) {
    const label = `${m.name}, lượt ${s}/${x.sets}`;
    out.push(wait(s === 1 ? 'ready' : 'rest', s === 1 ? 10 : 30, s === 1 ? m.name : 'Nghỉ', m.motion, { sub: s === 1 ? m.how : `Tiếp theo: lượt ${s}/${x.sets}` }));
    if (x.secs) {
      out.push({ kind: 'work', dur: x.secs, beep: true, at: (e) => ({ motion: m.motion, t: loopAt(m.motion, e), big: clock(x.secs - e), cue: label, sub: m.cue }) });
      continue;
    }
    for (let h = 0; h < (m.sides ? 2 : 1); h++) {
      if (h) out.push(wait('ready', 4, 'Đổi chân', m.motion, { flip: true }));
      for (let n = 1; n <= x.reps; n++) {
        out.push({ kind: 'work', dur: d, say: String(n), flip: Boolean(h), at: (e) => ({ motion: m.motion, t: e % d, big: `${n}/${x.reps}`, cue: label, sub: m.cue }) });
      }
    }
  }
  return out;
}

// ---- Đi và chạy ----
export function runSegments(run) {
  const seg = (id, mins, cue) => ({
    kind: id === 'run' ? 'call' : 'work', dur: mins * 60, say: cue, beep: true,
    at: (e) => ({ motion: MOVES[id].motion, t: loopAt(MOVES[id].motion, e), big: clock(mins * 60 - e), cue, sub: MOVES[id].cue }),
  });
  const out = [seg('walk', 5, 'Khởi động: đi bộ')];
  for (let i = 1; i <= run.times; i++) {
    const n = run.times > 1 ? ` (${i}/${run.times})` : '';
    if (run.run) out.push(seg('run', run.run, `Chạy chậm${n}`));
    if (run.walk) out.push(seg('walk', run.walk, run.run ? `Đi bộ${n}` : 'Đi nhanh'));
  }
  out.push(seg('walk', 5, 'Thả lỏng: đi chậm lại'));
  return out;
}

export const length = (segments) => segments.reduce((a, s) => a + s.dur, 0);
export const minutes = (segments) => Math.max(1, Math.round(length(segments) / 60));

/** Trạng thái tại giây thứ `e`, hoặc null khi đã hết. */
export function stateAt(segments, e) {
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (e < s.dur) return { kind: s.kind, index: i, left: s.dur - e, flip: Boolean(s.flip), ...s.at(e) };
    e -= s.dur;
  }
  return null;
}

// ---- Khối bài tập cho màn tập ----
const demo = (id) => MOVES[id];
const list = (ids) => ids.map((id) => MOVES[id].name).join(', ');

export function warmupBlock() {
  return {
    id: 'warmup', title: 'Khởi động', amount: `${WARMUP.length} động tác`, segments: WARMUP.flatMap((id) => moveSegments(id, 50)),
    how: [`${list(WARMUP)}.`, 'Mỗi động tác 50 giây, app tự chuyển sang động tác tiếp theo.'],
    focus: 'Làm nhẹ, ấm người là được.', motion: demo('jog').motion,
  };
}
export function stretchBlock() {
  return {
    id: 'stretch', title: 'Giãn cơ', amount: `${STRETCH.length} động tác`, segments: STRETCH.flatMap((id) => moveSegments(id, 50)),
    how: [`${list(STRETCH)}.`, 'Giữ yên, căng nhẹ, thở chậm. App nhắc khi đổi bên.'],
    focus: 'Căng nhẹ là đủ. Đau thì nới ra.', motion: demo('quadStretch').motion,
  };
}
export function strengthBlock(items, easy) {
  return {
    id: 'strength', title: 'Thể lực', amount: `${items.length} bài, mỗi bài ${items[0].sets} lượt`, segments: items.flatMap((x) => setSegments(x, easy)),
    how: items.map((x) => `${MOVES[(easy && MOVES[x.id].easy) || x.id].name}: ${x.sets} lượt, mỗi lượt ${x.secs ? `${x.secs} giây` : `${x.reps} lần${MOVES[x.id].sides ? ' mỗi chân' : ''}`}`),
    focus: 'Nghỉ 30 giây giữa các lượt. Mệt quá thì dừng sớm, không cố.', motion: demo(items[0].id).motion, canEase: true, easy,
  };
}
export function roundsBlock({ known, count, work, rest = 60, gap = 3 }) {
  const calls = combosFor(known);
  return {
    id: 'rounds', title: 'Đánh hiệp', amount: `${count} hiệp x ${work / 60 >= 1 ? `${String(work / 60).replace('.', ',')} phút` : `${work} giây`}`,
    segments: rounds({ calls, count, work, rest, gap }), realtime: true,
    how: gap ? ['App đọc hiệu lệnh, bạn đánh ngay rồi về thế thủ.', `Hôm nay có: ${calls.slice(-6).map((c) => c.text).join(' · ')}`, 'Giữa các lệnh thì nhún nhẹ và di chuyển.']
      : ['Tự đánh theo ý mình đến khi có chuông.', 'Giữa các hiệp nghỉ, thả lỏng tay.'],
    focus: 'Đánh khoảng 60% sức, thở đều.', motion: calls.length ? callMotion(calls.at(-1)).motion : IDLE.guard,
  };
}
export function runBlock(run) {
  return {
    id: 'run', title: run.run ? 'Chạy bộ' : 'Đi bộ', amount: runLabel(run), segments: runSegments(run), realtime: true,
    how: ['5 phút đầu đi bộ khởi động, 5 phút cuối đi chậm lại.', 'App đọc khi đổi nhịp. Giữ màn hình mở để nghe được.', 'Vẫn nói được câu ngắn là vừa sức.'],
    focus: 'Mệt quá thì chuyển sang đi bộ, không sao cả.', motion: MOVES[run.run ? 'run' : 'walk'].motion,
  };
}
export const drillBlocks = (L, only) => L.drills.map((d, i) => ({
  id: i, title: d.name, amount: d.amount, how: d.how, focus: d.focus, motion: L.motion, view: L.view, segments: drillSegments(L, d),
})).filter((b) => !only || only.includes(b.id));
