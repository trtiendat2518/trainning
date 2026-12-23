import { Figure } from './figure.js';
import { load } from './store.js';
import { stateAt, minutes } from './timeline.js';
import * as sound from './audio.js';

/**
 * Màn tập toàn màn hình: giới thiệu, đếm, làm theo hình.
 * blocks: danh sách khối bài. onBlock(id, giây) gọi khi xong một khối, onEnd() khi xong hết.
 */
export function openCoach({ blocks, start = 0, onBlock, onEnd, onEase }) {
  const box = document.createElement('dialog');
  box.className = 'coach';
  document.body.append(box);
  let fig = null;
  let raf = 0;
  let lock = null;
  let running = false;
  let current = start;

  const wake = async () => {
    try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; }
  };
  const stop = () => {
    running = false;
    cancelAnimationFrame(raf);
    fig?.destroy();
    fig = null;
    lock?.release().catch(() => {});
    lock = null;
    sound.hush();
  };
  const figure = (b) => new Figure(box.querySelector('canvas'), { motion: b.motion, leftHanded: load().leftHanded, view: b.view || b.motion.view || 'side' });

  const intro = (i, doneTitle) => {
    stop();
    current = i;
    const b = blocks[i];
    box.innerHTML = `
      <div class="brief">
        <header><b>${blocks.length > 1 ? `Bài ${i + 1}/${blocks.length}` : 'Chuẩn bị'}</b><button type="button" class="link" data-act="close">Đóng</button></header>
        ${doneTitle ? `<p class="passed">Xong: ${doneTitle}</p>` : ''}
        <h1>${b.title}</h1>
        <p class="amount">${b.amount} <small>khoảng ${minutes(b.segments)} phút</small></p>
        <canvas></canvas>
        <ol>${b.how.map((h) => `<li>${h}</li>`).join('')}</ol>
        <p class="focus"><b>Chú ý:</b> ${b.focus}</p>
        ${b.canEase ? `<label class="switch"><span>Bản dễ hơn (quỳ gối)</span><input type="checkbox" role="switch" data-ease ${b.easy ? 'checked' : ''}></label>` : ''}
        <div class="actions">
          ${blocks.length > 1 && i + 1 < blocks.length ? '<button type="button" class="second" data-act="skip">Bỏ qua</button>' : ''}
          <button type="button" class="primary" data-act="start">Bắt đầu</button>
        </div>
      </div>`;
    fig = figure(b);
    fig.speed = b.motion.bare ? 1 : 0.6;
    fig.play();
  };

  const run = (i) => {
    stop();
    const b = blocks[i];
    box.innerHTML = `
      <div class="live">
        <header><b>${b.title}</b><button type="button" class="link" data-act="close">Thoát</button></header>
        <div class="bar"><i></i></div>
        <p class="big" data-big></p>
        <p class="cue" data-cue></p>
        <p class="sub" data-sub></p>
        <canvas role="img" aria-label="Hình mẫu"></canvas>
        <div class="actions">
          <button type="button" class="second" data-act="next">Qua đoạn này</button>
          <button type="button" class="primary" data-act="pause">Tạm dừng</button>
        </div>
      </div>`;
    const el = (n) => box.querySelector(`[data-${n}]`);
    const [big, cue, sub, bar] = [el('big'), el('cue'), el('sub'), box.querySelector('.bar i')];
    const live = box.firstElementChild;
    const total = b.segments.reduce((a, s) => a + s.dur, 0);
    const left = load().leftHanded;
    fig = figure(b);
    wake();
    running = true;
    let e = 0;
    let skipped = 0;
    let last = Date.now();
    let seg = -1;
    let said = null;
    let warned = false;
    run.skip = () => {
      const s = stateAt(b.segments, e);
      if (s) { e += s.left + 0.001; skipped += s.left; }
    };
    const set = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    const tick = () => {
      const now = Date.now();
      // Hiệp và chạy tính theo giờ thật kể cả khi khoá máy. Bài đếm số lần thì dừng chờ bạn quay lại.
      const dt = Math.max(now - last, 0) / 1000;
      if (running) e += b.realtime ? dt : Math.min(dt, 0.25);
      last = now;
      const s = stateAt(b.segments, e);
      if (!s) {
        sound.bell(3);
        onBlock?.(b.id, Math.min(e, total) - skipped);
        if (i + 1 < blocks.length) intro(i + 1, b.title);
        else { box.close(); onEnd?.(); }
        return;
      }
      const def = b.segments[s.index];
      if (s.index !== seg) {
        const before = b.segments[seg];
        seg = s.index;
        said = null;
        warned = false;
        if (def.bell || before?.bell) sound.bell(def.kind === 'rest' ? 2 : 1);
        else if (def.beep) sound.beep(988, 0.3);
        if (def.say && dt < 2) sound.speak(def.say);
      }
      if (s.call && s.key !== said) { said = s.key; sound.speak(s.say); }
      if (def.bell && !warned && def.dur > 20 && s.left <= 10) { warned = true; sound.clap(); }
      set(big, s.big);
      set(cue, s.cue);
      set(sub, s.sub || '');
      big.classList.toggle('long', s.big.length > 6);
      live.dataset.kind = s.call ? 'call' : s.kind;
      bar.style.transform = `scaleX(${Math.min(e / total, 1)})`;
      if (fig.motion !== s.motion) {
        fig.setMotion(s.motion);
        if (s.motion.view) fig.look(s.motion.view);
      }
      fig.flip(left !== s.flip);
      fig.seek(s.t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };

  box.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') box.close();
    if (act === 'start') { sound.unlock(); run(current); }
    if (act === 'skip') intro(current + 1);
    if (act === 'next') run.skip();
    if (act === 'pause') {
      running = !running;
      if (!running) sound.hush();
      e.target.textContent = running ? 'Tạm dừng' : 'Tập tiếp';
    }
  });
  box.addEventListener('change', (e) => {
    if ('ease' in e.target.dataset) { blocks[current] = onEase(e.target.checked); intro(current); }
  });
  const relock = () => { if (document.visibilityState === 'visible' && running) wake(); };
  const leave = () => box.close();
  document.addEventListener('visibilitychange', relock);
  addEventListener('hashchange', leave);
  box.addEventListener('close', () => {
    stop();
    document.removeEventListener('visibilitychange', relock);
    removeEventListener('hashchange', leave);
    box.remove();
  });

  intro(start);
  box.showModal();
  box.querySelector('[data-act=start]').focus({ focusVisible: false });
}
