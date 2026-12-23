import { Figure } from './figure.js';
import { LESSONS, ORDER } from './lessons.js';
import { sessionAt } from './program.js';
import { load, checked, setCheck, markDone, addEntry, kcal } from './store.js';
import { drillBlocks, minutes } from './timeline.js';
import { openCoach } from './coach.js';
import { openSheet } from './sheet.js';

const FIST = `
<div class="closeups">
  <figure>
    <svg viewBox="0 0 150 128" role="img" aria-label="Nắm đấm nhìn từ trước: ngón cái khoá ngoài ngón trỏ và ngón giữa">
      <g class="hand">
        <rect x="24" y="22" width="26" height="52" rx="12" class="hit"/><rect x="50" y="19" width="26" height="55" rx="12" class="hit"/>
        <rect x="76" y="22" width="25" height="51" rx="12"/><rect x="101" y="28" width="22" height="43" rx="11"/>
        <path d="M22 70c0-10 9-15 19-12l34 9c8 2 11 9 8 15s-9 8-16 6L40 99c-10 2-18-6-18-15Z"/>
      </g>
    </svg>
    <figcaption>Ngón cái khoá bên ngoài. Chạm bằng khớp ngón trỏ và ngón giữa.</figcaption>
  </figure>
  <figure>
    <svg viewBox="0 0 150 128" role="img" aria-label="Cổ tay thẳng là đúng, cổ tay gập là sai">
      <g class="hand"><path d="M8 24h72v24H8z"/><rect x="74" y="15" width="44" height="40" rx="13"/></g>
      <path class="ok" d="M8 36h118M132 34l5 6 9-13"/>
      <g class="hand"><path d="M8 74h72v24H8z"/><rect x="74" y="70" width="44" height="40" rx="13" transform="rotate(32 80 86)"/></g>
      <path class="bad" d="M8 86h72l40 25M133 74l12 12M145 74l-12 12"/>
    </svg>
    <figcaption>Cổ tay thẳng với cẳng tay. Gập cổ tay rất dễ trật.</figcaption>
  </figure>
</div>`;

const VIEW_NAMES = { side: 'Ngang', front: 'Trước', back: 'Sau lưng' };
const VIEW_ORDER = ['side', 'front', 'back'];
const SPEEDS = [0.5, 1, 0.25];
const SPEED_NAMES = { 0.25: '¼x', 0.5: '½x', 1: '1x' };

export function lessonView(root, id) {
  const L = LESSONS[id];
  const s = sessionAt(load().pos);
  const planned = s.lessons?.find((x) => x.id === id);
  const inSession = planned && !load().done[`learn:${id}`];
  const blocks = drillBlocks(L, inSession && !planned.isNew ? [1, 2] : null);
  const mins = blocks.reduce((a, b) => a + minutes(b.segments), 0);

  root.innerHTML = `
    <div class="screen lesson">
      <header class="top">
        <a class="back" href="${inSession ? '#/today' : '#/boxing'}" aria-label="Quay lại">‹</a>
        <div><h1>${L.title}</h1><small>Bài ${L.order}/${ORDER.length}${L.number ? `, đòn số ${L.number}` : ''}</small></div>
      </header>
      <section class="stage" aria-label="Hình động">
        <canvas role="img" aria-label="Hình động ${L.title}. Kéo ngang để xoay góc nhìn."></canvas>
        <button type="button" class="chip left" data-act="view"></button>
        <button type="button" class="chip right" data-act="speed"></button>
      </section>
      <div class="card" aria-live="polite" data-card></div>
      <div class="transport">
        <button type="button" data-act="prev" aria-label="Trước">‹</button>
        <button type="button" class="play" data-act="play"></button>
        <button type="button" data-act="next" aria-label="Sau">›</button>
      </div>
      <div class="tools">
        <button type="button" data-act="mistakes">Lỗi hay gặp</button>
        <button type="button" data-act="tips">Mẹo</button>
        <button type="button" data-act="checks"></button>
      </div>
      <button type="button" class="primary" data-act="train">Tập bài này, khoảng ${mins} phút</button>
    </div>`;

  const $ = (q) => root.querySelector(q);
  const act = (n) => $(`[data-act="${n}"]`);
  const card = $('[data-card]');
  let view = L.view;
  let speed = 0;
  // mode: 'play' chạy lặp, 'step' xem từng bước, 'wrong' xem động tác sai.
  let mode = 'play';
  let index = 0;

  const fig = new Figure($('canvas'), { motion: L.motion, leftHanded: load().leftHanded, view });
  const playing = (on) => {
    if (on) fig.play(); else fig.pause();
    act('play').textContent = on ? 'Dừng' : 'Chạy';
  };
  const setView = (v) => {
    view = v;
    act('view').textContent = v ? `Nhìn: ${VIEW_NAMES[v]}` : 'Nhìn: tự xoay';
    if (v) fig.setView(v);
  };
  const setSpeed = (i) => {
    speed = i % SPEEDS.length;
    fig.speed = SPEEDS[speed];
    act('speed').textContent = `Tốc độ ${SPEED_NAMES[SPEEDS[speed]]}`;
  };
  const countChecks = () => { act('checks').textContent = `Tự chấm ${checked(id).length}/${L.checks.length}`; };

  const shows = L.mistakes.filter((m) => m.motion);
  const render = () => {
    $('.stage').classList.toggle('wrong', mode === 'wrong');
    if (mode === 'play') card.innerHTML = `<p>${L.summary}</p><p class="hint">Bấm › để xem từng bước.</p>`;
    if (mode === 'step') card.innerHTML = `<p><b>${index + 1}/${L.steps.length} ${L.steps[index].title}</b></p><p>${L.steps[index].text}</p>`;
    if (mode === 'wrong') card.innerHTML = `<p><b class="bad-text">Sai: ${shows[index].title}</b></p><p>${shows[index].fix}</p><button type="button" class="link" data-act="right">Xem bản đúng</button>`;
  };
  const showStep = (i) => {
    if (mode === 'wrong') fig.setMotion(L.motion);
    mode = 'step';
    index = (i + L.steps.length) % L.steps.length;
    playing(false);
    fig.seek(L.steps[index].show);
    render();
  };
  const showWrong = (i) => {
    mode = 'wrong';
    index = (i + shows.length) % shows.length;
    const m = shows[index];
    fig.setMotion(m.motion, m.mark);
    setView(m.view);
    fig.seek(0);
    playing(true);
    render();
  };
  const showRight = () => {
    mode = 'play';
    fig.setMotion(L.motion);
    setView(L.view);
    fig.seek(0);
    playing(true);
    render();
  };

  const actions = {
    view: () => setView(VIEW_ORDER[(VIEW_ORDER.indexOf(view) + 1) % 3]),
    speed: () => setSpeed(speed + 1),
    play: () => {
      const on = !fig.playing;
      if (on && mode === 'step') { mode = 'play'; render(); }
      playing(on);
    },
    prev: () => (mode === 'wrong' ? showWrong(index - 1) : showStep(mode === 'step' ? index - 1 : L.steps.length - 1)),
    next: () => (mode === 'wrong' ? showWrong(index + 1) : showStep(mode === 'step' ? index + 1 : 0)),
    right: showRight,
    mistakes: () => {
      const { body, close } = openSheet('Lỗi hay gặp', `<ul class="rows">${L.mistakes.map((m) => `<li><div><b>${m.title}</b><p>${m.fix}</p></div>${m.motion ? `<button type="button" class="small" data-i="${shows.indexOf(m)}">Xem lỗi</button>` : ''}</li>`).join('')}</ul>`);
      body.onclick = (e) => {
        const b = e.target.closest('[data-i]');
        if (b) { close(); showWrong(Number(b.dataset.i)); }
      };
    },
    tips: () => openSheet('Mẹo', L.tips.map((t) => (t === 'fist' ? `<h3>Nắm tay đúng</h3>${FIST}` : `<h3>${t[0]}</h3><p>${t[1]}</p>`)).join('')),
    checks: () => {
      const done = checked(id);
      const { body } = openSheet('Tự chấm', `<p>Tick khi bạn làm được. Đủ hết là đạt bài này.</p><ul class="ticks">${L.checks.map((c, i) => `<li><label><input type="checkbox" data-i="${i}" ${done.includes(i) ? 'checked' : ''}><span>${c}</span></label></li>`).join('')}</ul>`, countChecks);
      body.onchange = (e) => setCheck(id, Number(e.target.dataset.i), e.target.checked);
    },
    train: () => {
      playing(false);
      let secs = 0;
      openCoach({
        blocks,
        onBlock: (_, t) => { secs += t; },
        onEnd: () => {
          if (inSession) { markDone(`learn:${id}`, true, secs); location.hash = '#/today'; return; }
          const min = Math.max(1, Math.round(secs / 60));
          addEntry({ type: 'box', title: `Tập ${L.title}`, min, kcal: kcal(5.5, min) });
        },
      });
    },
  };
  root.onclick = (e) => {
    const b = e.target.closest('[data-act]');
    if (b) actions[b.dataset.act]();
  };
  $('canvas').addEventListener('turned', () => setView(null));

  setView(view);
  setSpeed(0);
  countChecks();
  render();
  fig.seek(0);
  playing(!matchMedia('(prefers-reduced-motion: reduce)').matches);
  return () => { fig.destroy(); root.onclick = null; };
}
