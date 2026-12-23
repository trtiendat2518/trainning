import { skeleton, poseAt, mirror, add, sub, mul, dot } from './rig.js';

export const VIEWS = { side: -72, front: -14, back: -158 };
const TILT = 0.12;
const CAMERA = { focus: [0.3, 0.93, 0], w: 1.68, h: 2.0 };

function palette(el) {
  const css = getComputedStyle(el);
  const v = (n) => css.getPropertyValue(n).trim();
  return {
    lead: v('--lead'), rear: v('--rear'), warn: v('--warn'), line: v('--stage-line'),
    outline: '#2a2f36', foe: '#7d8b95',
    skin: '#c98d66', skinFar: '#b27a56', hair: '#241d1b',
    top: '#f4f6f7', topFar: '#d7dde1', shorts: '#26343f', shortsFar: '#1c2730',
    shoe: '#f4f6f7', shoeFar: '#d7dde1',
  };
}

// Bao lồi quanh các hình tròn: tạo khối thon mượt cho tay, chân, thân.
function hull(circles) {
  const pts = [];
  for (const [x, y, r] of circles) {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r]);
    }
  }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => {
    const out = [];
    for (const p of list) {
      while (out.length > 1 && turn(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop();
      out.push(p);
    }
    out.pop();
    return out;
  };
  return half(pts).concat(half(pts.reverse()));
}

/** Trình phát hình động trên một thẻ canvas. */
export class Figure {
  constructor(canvas, { motion, leftHanded = false, onTick, view = 'side' }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.leftHanded = leftHanded;
    this.onTick = onTick;
    this.speed = 0.5;
    this.playing = false;
    this.t = 0;
    this.azimuth = VIEWS[view];
    this.setMotion(motion);
    this.bindDrag();
    this.resizer = new ResizeObserver(() => this.draw());
    this.resizer.observe(canvas);
    this.scheme = matchMedia('(prefers-color-scheme: dark)');
    this.redraw = () => this.draw();
    this.scheme.addEventListener('change', this.redraw);
  }

  /** motion: { frames, reach, threats, camera, bare }. mark: khớp cần khoanh khi xem lỗi. */
  setMotion(motion, mark = null) {
    this.motion = motion;
    this.frames = motion.frames;
    this.mark = mark;
    this.duration = this.frames.at(-1).t;
    this.camera = { ...CAMERA, ...motion.camera };
    // Đường đi của nắm tay ra đòn, vẽ chấm để thấy đi thẳng hay đi vòng.
    this.reach = (motion.reach || []).map((r) => {
      const path = [];
      for (let t = r.from; t <= r.to; t += 0.012) path.push(this.skeletonAt(t)[r.hand].knuckle);
      return { ...r, path, target: this.skeletonAt(r.hit)[r.hand].knuckle };
    });
  }

  flip(on) {
    if (this.leftHanded === on) return;
    this.leftHanded = on;
    this.setMotion(this.motion, this.mark);
  }

  skeletonAt(t) {
    const s = skeleton(poseAt(this.frames, t));
    return this.leftHanded ? mirror(s) : s;
  }

  play() {
    if (this.playing) return;
    this.playing = true;
    let last = performance.now();
    const step = (now) => {
      if (!this.playing) return;
      this.t = (this.t + (Math.min(Math.max(now - last, 0), 100) / 1000) * this.speed) % this.duration;
      last = now;
      this.draw();
      this.onTick?.(this.t);
      this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  pause() {
    this.playing = false;
    cancelAnimationFrame(this.raf);
  }

  seek(t) {
    this.t = t;
    this.draw();
    this.onTick?.(t);
  }

  look(name) {
    cancelAnimationFrame(this.viewRaf);
    this.azimuth = VIEWS[name];
  }

  setView(name) {
    const from = this.azimuth;
    const to = VIEWS[name];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      this.azimuth = to;
      this.draw();
      return;
    }
    const start = performance.now();
    cancelAnimationFrame(this.viewRaf);
    const step = (now) => {
      const k = Math.min((now - start) / 350, 1);
      this.azimuth = from + (to - from) * (1 - (1 - k) ** 3);
      this.draw();
      if (k < 1) this.viewRaf = requestAnimationFrame(step);
    };
    this.viewRaf = requestAnimationFrame(step);
  }

  bindDrag() {
    let x = null;
    this.canvas.addEventListener('pointerdown', (e) => {
      x = e.clientX;
      cancelAnimationFrame(this.viewRaf);
      this.canvas.setPointerCapture(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (x === null) return;
      this.azimuth += (e.clientX - x) * 0.6 * (this.leftHanded ? -1 : 1);
      x = e.clientX;
      this.draw();
      this.canvas.dispatchEvent(new CustomEvent('turned'));
    });
    const stop = () => { x = null; };
    this.canvas.addEventListener('pointerup', stop);
    this.canvas.addEventListener('pointercancel', stop);
  }

  destroy() {
    this.pause();
    cancelAnimationFrame(this.viewRaf);
    this.resizer.disconnect();
    this.scheme.removeEventListener('change', this.redraw);
  }

  draw() {
    const { canvas, ctx } = this;
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    if (!w || !h) return;
    const dpr = Math.min(devicePixelRatio || 1, 3);
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const C = palette(canvas);
    const scale = Math.min(w / this.camera.w, h / this.camera.h);
    const az = ((this.leftHanded ? -this.azimuth : this.azimuth) * Math.PI) / 180;
    const cam = [Math.cos(az), 0, Math.sin(az)];
    const camRight = [cam[2], 0, -cam[0]];
    const P = (p) => {
      const q = sub(p, this.camera.focus);
      const near = dot(q, cam);
      return [w / 2 + dot(q, camRight) * scale, h / 2 - (q[1] - near * TILT) * scale, near + q[1] * TILT];
    };
    const s = this.skeletonAt(this.t);

    this.drawFloor(P, C, scale, s);

    const items = [];
    // Mỗi hình gồm một hay nhiều khối liền nhau. `above`: luôn nằm trên một hình đã vẽ.
    const shape = (blocks, color, { bias = 0, above = -Infinity, line = true } = {}) => {
      let sum = 0;
      let n = 0;
      const pts = blocks.map((parts) => hull(parts.map(([p, r]) => {
        const q = P(p);
        sum += q[2];
        n += 1;
        return [q[0], q[1], r * scale];
      })));
      const depth = Math.max(sum / n + bias, above + 0.001);
      items.push({ depth, color, pts, line });
      return depth;
    };
    const along = (a, b, k) => add(a, mul(sub(b, a), k));

    // Thân
    const chestLow = add(add(s.chest, mul(s.spine, -0.16)), mul(s.chestDir, 0.02));
    const torso = shape([
      [[s.lead.shoulder, 0.052], [s.rear.shoulder, 0.052], [chestLow, 0.112], [s.waist, 0.1]],
      [[chestLow, 0.112], [s.waist, 0.1], [s.lead.hip, 0.085], [s.rear.hip, 0.085]],
    ], C.top);
    shape([[[add(s.hip, mul(s.spine, 0.035)), 0.1], [s.lead.hip, 0.095], [s.rear.hip, 0.095]]], C.shorts, { above: torso });
    shape([[[add(s.chest, mul(s.spine, 0.02)), 0.052], [add(s.head, mul(s.headUp, -0.06)), 0.048]]], C.skinFar, { bias: -0.02 });

    for (const [name, L] of [['lead', s.lead], ['rear', s.rear]]) {
      const far = P(L.shoulder)[2] < P(s.chest)[2] - 0.02;
      const farLeg = P(L.hip)[2] < P(s.hip)[2] - 0.01;
      const skin = far ? C.skinFar : C.skin;
      const legSkin = farLeg ? C.skinFar : C.skin;
      const shoe = farLeg ? C.shoeFar : C.shoe;
      const thigh = shape([[[L.hip, 0.088], [L.knee, 0.056]]], legSkin, { bias: 0.01 });
      shape([[[L.hip, 0.096], [along(L.hip, L.knee, 0.72), 0.08]]], farLeg ? C.shortsFar : C.shorts, { above: thigh });
      const shin = shape([[[L.knee, 0.055], [along(L.knee, L.ankle, 0.32), 0.056], [L.ankle, 0.038]]], legSkin);
      shape([
        [[along(L.knee, L.ankle, 0.66), 0.047], [L.ankle, 0.045]],
        [[L.foot.heel, 0.036], [L.ankle, 0.044], [L.foot.ball, 0.04], [L.foot.toe, 0.03]],
      ], shoe, { above: shin });

      shape([[[L.shoulder, 0.06], [L.elbow, 0.043]]], skin, { bias: 0.01 });
      const fore = shape([[[L.elbow, 0.043], [along(L.elbow, L.wrist, 0.3), 0.045], [L.wrist, 0.032]]], skin, { bias: 0.014 });
      if (this.motion.bare) {
        shape([[[L.wrist, 0.03], [add(L.wrist, mul(L.dir, 0.05)), 0.038], [add(L.wrist, mul(L.dir, 0.09)), 0.03]]], skin, { above: fore });
        continue;
      }
      shape([[[add(L.wrist, mul(L.dir, -0.05)), 0.038], [L.wrist, 0.042]]], '#ffffff', { above: fore });
      const glove = shape([[[add(L.wrist, mul(L.dir, 0.02)), 0.05], [L.glove, 0.066], [L.knuckle, 0.06]]], C[name], { bias: 0.02 });
      const thumbNear = P(L.thumb)[2] > P(L.glove)[2];
      shape([[[L.thumb, 0.028], [add(L.thumb, mul(L.dir, 0.03)), 0.024]]], C[name], thumbNear ? { above: glove } : { bias: 0 });
    }

    // Đầu: a = ra trước, b = lên, c = sang bên phải mặt.
    const f = s.face;
    const fr = [-f[2] / (Math.hypot(f[0], f[2]) || 1), 0, f[0] / (Math.hypot(f[0], f[2]) || 1)];
    const facing = dot(f, cam);
    const hu = s.headUp;
    const at = (a, b, c = 0) => add(add(s.head, mul(f, a)), add(mul(hu, b), mul(fr, c)));
    const skull = shape([[[at(-0.012, 0.03), 0.094], [at(0.035, -0.062), 0.05]]], C.skin, { bias: 0.02 });
    const hair = [[[at(-0.012, 0.062), 0.082], [at(-0.05, 0.03), 0.078]]];
    if (facing > 0.55) shape(hair, C.hair, { bias: -0.12 });
    else shape(hair, C.hair, { above: skull });
    if (facing > -0.35) shape([[[at(0.086, 0.004), 0.011], [at(0.096, -0.016), 0.016]]], C.skin, { above: skull, line: facing < 0.5 });
    for (const c of [-1, 1]) {
      const look = dot(add(mul(f, 0.9), mul(fr, c * 0.45)), cam);
      if (look > 0.2) {
        shape([[[at(0.078, 0.012, c * 0.034), 0.0095]]], C.hair, { above: skull + 0.002, line: false });
        shape([[[at(0.08, 0.034, c * 0.02), 0.005], [at(0.07, 0.036, c * 0.05), 0.005]]], C.hair, { above: skull + 0.002, line: false });
      }
      if (dot(fr, cam) * c > 0.3) shape([[[at(-0.018, 0.012, c * 0.09), 0.018], [at(-0.012, -0.01, c * 0.088), 0.013]]], C.skinFar, { above: skull + 0.004 });
    }

    const live = this.reach.filter((r) => this.reach.length === 1 || (this.t >= r.from - 0.05 && this.t <= r.hit + 0.18));
    for (const r of live) {
      let prev = null;
      for (const p of r.path) {
        const q = P(p);
        if (prev && Math.hypot(q[0] - prev[0], q[1] - prev[1]) < scale * 0.045) continue;
        prev = q;
        shape([[[p, 0.009]]], this.mark ? C.warn : C[r.hand], { line: false });
      }
    }
    // Nắm đấm của đối thủ, để thấy né hoặc đỡ cái gì.
    for (const th of this.motion.threats || []) {
      if (this.t < th.from || this.t > th.to) continue;
      const p = this.threatAt(th);
      const back = this.threatAt(th, -0.05);
      shape([[[p, 0.07], [add(p, mul(sub(back, p), 0.5)), 0.055]]], C.foe);
    }

    items.sort((a, b) => a.depth - b.depth);
    ctx.lineJoin = 'round';
    for (const it of items) {
      ctx.beginPath();
      for (const block of it.pts) {
        block.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
      }
      if (it.line) {
        ctx.strokeStyle = C.outline;
        ctx.lineWidth = Math.max(1.5, scale * 0.012);
        ctx.stroke();
      }
      ctx.fillStyle = it.color;
      ctx.fill();
    }
    this.drawTarget(P, C, scale);
    if (this.mark) this.drawMark(P, C, scale, s);
  }

  drawFloor(P, C, scale, s) {
    const { ctx } = this;
    ctx.strokeStyle = C.line;
    ctx.lineWidth = 1;
    // Ô sàn 0,3 m để ước lượng khoảng cách hai chân.
    for (let i = -3; i <= 4; i++) {
      const a = i * 0.3 - 0.15;
      this.line(P([a, 0, -0.6]), P([a, 0, 0.6]));
    }
    for (let i = -2; i <= 2; i++) this.line(P([-1.05, 0, i * 0.3]), P([1.05, 0, i * 0.3]));
    ctx.fillStyle = 'rgba(12, 20, 28, .16)';
    for (const L of [s.lead, s.rear]) {
      const p = P([L.foot.ball[0], 0, L.foot.ball[2]]);
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], scale * 0.13, scale * 0.035, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  line(a, b) {
    this.ctx.beginPath();
    this.ctx.moveTo(a[0], a[1]);
    this.ctx.lineTo(b[0], b[1]);
    this.ctx.stroke();
  }

  threatAt(th, shift = 0) {
    const k = Math.min(Math.max((this.t + shift - th.from) / (th.hit - th.from), -0.3), 1);
    const [a, b] = th.path;
    const p = [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k);
    // Đòn móc đi vòng cung ra trước mặt.
    if (th.arc) p[0] += Math.sin(Math.max(k, 0) * Math.PI) * 0.18;
    return this.leftHanded ? mirror(p) : p;
  }

  drawTarget(P, C, scale) {
    const { ctx } = this;
    for (const r of this.reach) {
      const hit = this.t > r.hit - 0.05 && this.t < r.hit + 0.14;
      if (this.reach.length > 1 && !hit) continue;
      const q = P(r.target);
      ctx.strokeStyle = this.mark ? C.warn : C[r.hand];
      ctx.lineWidth = hit ? 3 : 1.5;
      ctx.beginPath();
      ctx.arc(q[0], q[1], scale * (hit ? 0.1 : 0.08), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  drawMark(P, C, scale, s) {
    const at = { leadElbow: s.lead.elbow, leadHand: s.lead.glove, rearHand: s.rear.glove, head: s.head, leadFoot: s.lead.foot.ball, rearFoot: s.rear.foot.ball, hip: s.hip, leadKnee: s.lead.knee }[this.mark];
    const q = P(at);
    const { ctx } = this;
    ctx.strokeStyle = C.warn;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(q[0], q[1], scale * 0.14, 0, Math.PI * 2);
    ctx.stroke();
  }
}
