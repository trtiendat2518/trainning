import { LESSONS, ORDER } from './lessons.js';
import { MOVES } from './moves.js';
import { Figure } from './figure.js';
import { WEEKS, SLOTS, DAYS, TOTAL, sessionAt, runLabel } from './program.js';
import * as store from './store.js';
import { warmupBlock, stretchBlock, strengthBlock, roundsBlock, runBlock, drillBlocks, minutes, length } from './timeline.js';
import { openCoach } from './coach.js';
import { openSheet, num } from './sheet.js';
import { shortcutUrl, WRITE } from './health.js';
import { hasVietnamese } from './audio.js';

const { load, save, today } = store;
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const check = (on, label) => `<input type="checkbox" ${on ? 'checked' : ''} aria-label="${label}">`;
const typeName = (t) => (t === 'run' ? 'Đi/chạy' : 'Boxing');

function sessionItems(s) {
  if (s.type === 'run') {
    const run = runBlock(s.run);
    return [
      { id: 'run', title: run.title, sub: run.amount, block: run },
      { id: 'stretch', title: 'Giãn cơ', sub: stretchBlock().amount, block: stretchBlock() },
    ];
  }
  const strength = strengthBlock(s.strength, load().easy);
  const rounds = roundsBlock({ known: s.known, count: s.rounds, work: s.work * 60 });
  return [
    { id: 'warmup', title: 'Khởi động', sub: warmupBlock().amount, block: warmupBlock() },
    ...s.lessons.map((l) => ({
      id: `learn:${l.id}`, title: `${l.isNew ? 'Học' : 'Ôn'}: ${LESSONS[l.id].title}`, sub: l.isNew ? 'Xem hình, rồi tập theo' : 'Tập lại nhanh', href: `#/boxing/${l.id}`,
      mins: minutes(drillBlocks(LESSONS[l.id], l.isNew ? null : [1, 2]).flatMap((b) => b.segments)),
    })),
    { id: 'rounds', title: rounds.title, sub: rounds.amount, block: rounds },
    { id: 'strength', title: 'Thể lực', sub: s.strength.map((x) => MOVES[(load().easy && MOVES[x.id].easy) || x.id].name).join(', '), block: strength },
    { id: 'stretch', title: 'Giãn cơ', sub: stretchBlock().amount, block: stretchBlock() },
  ];
}
const itemMins = (it) => it.mins ?? minutes(it.block.segments);

// Calo: đi nhanh 4,3 MET, chạy chậm 8 MET, buổi boxing trộn 5,5 MET.
function burn(s, mins) {
  if (s.type === 'box') return store.kcal(5.5, mins);
  const runMin = s.run.run * s.run.times;
  const share = runMin / (length(runBlock(s.run).segments) / 60);
  return store.kcal(4.3 + (8 - 4.3) * share, mins);
}

function finishSheet(s, refresh) {
  const planned = sessionItems(s).reduce((a, it) => a + itemMins(it), 0);
  const real = Math.round(load().secs / 60);
  const { body, close } = openSheet('Xong buổi tập', `
    <p>Tuần ${s.week}, buổi ${s.index + 1}. Kiểm tra lại số liệu rồi lưu.</p>
    <label class="field"><span>Số phút</span><input inputmode="numeric" name="min" value="${real >= planned * 0.5 ? real : planned}"></label>
    ${s.type === 'run' ? '<label class="field"><span>Quãng đường, km (nếu biết)</span><input inputmode="decimal" name="km" placeholder="ví dụ 3,5"></label>' : ''}
    <button type="button" class="primary" data-save>Lưu buổi tập</button>`);
  body.querySelector('[data-save]').onclick = () => {
    const min = Math.max(1, Math.round(num(body.querySelector('[name=min]').value) || planned));
    const km = s.type === 'run' ? num(body.querySelector('[name=km]').value) : null;
    const names = s.type === 'run' ? runLabel(s.run) : s.lessons.map((l) => LESSONS[l.id].title).join(', ');
    store.finishSession({ type: s.type, title: `Tuần ${s.week}, buổi ${s.index + 1}: ${names}`, min, km, kcal: burn(s, min) });
    close();
    refresh();
  };
}

function weekSheet(refresh) {
  const { pos } = load();
  const week = sessionAt(pos).week;
  const first = (week - 1) * 5;
  const { body, close } = openSheet(`Tuần ${week}/${WEEKS}`, `
    <ul class="rows">${SLOTS.map((t, i) => {
      const s = sessionAt(first + i);
      const label = t === 'run' ? runLabel(s.run) : s.lessons.map((l) => LESSONS[l.id].title).join(', ');
      return `<li><div><b>Buổi ${i + 1}: ${typeName(t)}</b><p>${label}. Gợi ý: ${DAYS[i]}</p></div><em>${first + i < pos ? 'Đã xong' : first + i === pos ? 'Buổi này' : ''}</em></li>`;
    }).join('')}</ul>
    <p class="note">Lịch chỉ là gợi ý. Lỡ một buổi thì cứ tập tiếp buổi đó, không cần tập dồn.</p>
    <div class="actions">
      <button type="button" class="second" data-go="${first === pos && week > 1 ? first - 5 : first}">${first === pos && week > 1 ? 'Tập lại tuần trước' : 'Tập lại tuần này'}</button>
      <button type="button" class="second" data-go="${pos + 1}">Bỏ qua buổi này</button>
    </div>`);
  body.onclick = (e) => {
    const b = e.target.closest('[data-go]');
    if (!b) return;
    store.jumpTo(Math.min(Number(b.dataset.go), TOTAL));
    close();
    refresh();
  };
}

export function settingsSheet(refresh) {
  const s = load();
  const { body } = openSheet('Cài đặt', `
    <label class="switch"><span>Tôi thuận tay trái</span><input type="checkbox" role="switch" name="leftHanded" ${s.leftHanded ? 'checked' : ''}></label>
    <label class="switch"><span>Giọng đọc khi tập</span><input type="checkbox" role="switch" name="voice" ${s.voice ? 'checked' : ''}></label>
    <label class="switch"><span>Thể lực bản dễ hơn (quỳ gối)</span><input type="checkbox" role="switch" name="easy" ${s.easy ? 'checked' : ''}></label>
    ${hasVietnamese() ? '' : '<p class="note">Máy này chưa có giọng tiếng Việt, app sẽ đọc số bằng tiếng Anh. Trên iPhone, tải giọng Việt trong Cài đặt > Trợ năng > Nội dung được đọc > Giọng nói.</p>'}
    <h3>Màu trong hình</h3>
    <p class="legend"><i class="dot lead"></i>Tay trước <i class="dot rear"></i>Tay sau <i class="dot foe"></i>Đối thủ</p>`, refresh);
  body.onchange = (e) => save({ [e.target.name]: e.target.checked });
}

const installSheet = () => openSheet('Cài vào màn hình chính', `
  <ol class="steps"><li>Mở trang này bằng <b>Safari</b> trên iPhone.</li>
  <li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên). Không thấy thì bấm nút <b>…</b> trước.</li>
  <li>Chọn <b>Thêm vào MH chính</b>, rồi bấm <b>Thêm</b>.</li></ol>
  <p class="note">Từ đó hãy mở app bằng biểu tượng ngoài màn hình chính. Dữ liệu trong Safari và trong app lưu riêng nhau.</p>`);

// ---- Hôm nay ----
let forceNext = false;
export function todayView(root) {
  const refresh = () => todayView(root);
  const st = load();
  const s = sessionAt(st.pos);
  const items = sessionItems(s);
  const left = items.filter((it) => !st.done[it.id]);
  const last = st.history.findLast((h) => h.plan && h.day === today());
  const allDone = st.pos >= TOTAL;
  const rest = last && !forceNext && left.length === items.length;
  const pills = SLOTS.map((t, i) => {
    const p = (s.week - 1) * 5 + i;
    return `<i class="${p < st.pos ? 'on' : p === st.pos ? 'now' : ''}">Buổi ${i + 1}</i>`;
  }).join('');

  let main;
  let button;
  if (allDone) {
    main = '<div class="empty"><h2>Bạn đã xong 12 tuần</h2><p>Giữ nhịp bằng cách tập lại từ tuần 9, hoặc tự chọn bài ở tab Boxing và Chạy.</p></div>';
    button = '<button type="button" class="primary" data-act="again">Tập lại từ tuần 9</button>';
  } else if (rest) {
    main = `<div class="empty"><h2>Hôm nay xong rồi</h2><p>${last.min} phút${last.kcal ? `, khoảng ${last.kcal} kcal` : ''}. Uống nước, ngủ đủ.</p>
      <p>Buổi sau: <b>${typeName(s.type)}</b>, ${s.type === 'run' ? runLabel(s.run) : s.lessons.map((l) => LESSONS[l.id].title).join(', ')}.</p>
      <a class="second" href="${shortcutUrl(WRITE[last.type], String(last.min))}">Ghi vào Apple Health</a></div>`;
    button = '<button type="button" class="primary quiet" data-act="force">Tập luôn buổi sau</button>';
  } else {
    main = `<ul class="todo">${items.map((it) => `
      <li class="${st.done[it.id] ? 'done' : ''}" data-item="${it.id}">${check(st.done[it.id], `Đã xong: ${it.title}`)}
        <button type="button" data-open><span><b>${it.title}</b><small>${it.sub}</small></span><em>${itemMins(it)} phút</em></button></li>`).join('')}</ul>`;
    button = left.length
      ? `<button type="button" class="primary" data-act="go">${left.length === items.length ? 'Bắt đầu' : `Tiếp: ${left[0].title}`}</button>`
      : '<button type="button" class="primary" data-act="finish">Hoàn thành buổi tập</button>';
  }

  const total = items.reduce((a, it) => a + itemMins(it), 0);
  root.innerHTML = `
    <div class="screen">
      <header class="top"><div><h1>${allDone ? 'Hoàn thành' : `Tuần ${s.week}, buổi ${s.index + 1}`}</h1><small class="date">${new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric' })}${allDone || rest ? '' : `. ${typeName(s.type)}, khoảng ${total} phút`}</small></div>
        <button type="button" class="icon" data-act="settings" aria-label="Cài đặt"><svg viewBox="0 0 24 24"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg></button></header>
      <button type="button" class="week" data-act="week" aria-label="Xem cả tuần">${pills}</button>
      ${main}
      ${installed ? '' : '<button type="button" class="link install" data-act="install">Cài app vào màn hình chính</button>'}
      ${button}
    </div>`;

  const open = (it) => {
    if (it.href) { location.hash = it.href; return; }
    openCoach({
      blocks: [it.block],
      onBlock: (_, secs) => store.markDone(it.id, true, secs),
      onEnd: refresh,
      onEase: (easy) => { save({ easy }); return strengthBlock(s.strength, easy); },
    });
  };
  root.onclick = (e) => {
    const row = e.target.closest('[data-item]');
    if (row && e.target.closest('[data-open]')) { open(items.find((it) => it.id === row.dataset.item)); return; }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'go') open(left[0]);
    if (a === 'finish') finishSheet(s, () => { forceNext = false; refresh(); });
    if (a === 'week') weekSheet(refresh);
    if (a === 'settings') settingsSheet(refresh);
    if (a === 'install') installSheet();
    if (a === 'force') { forceNext = true; refresh(); }
    if (a === 'again') { store.jumpTo(40); refresh(); }
  };
  root.onchange = (e) => {
    const row = e.target.closest('[data-item]');
    if (row) { store.markDone(row.dataset.item, e.target.checked); refresh(); }
  };
  return () => { root.onclick = null; root.onchange = null; };
}

// ---- Boxing ----
const free = { count: 3, work: 120, rest: 60, gap: 3 };
function freeSheet() {
  const known = sessionAt(load().pos).known || sessionAt(load().pos - 1).known || ['stance', 'footwork'];
  const pick = (name, items) => `<div class="field"><span>${{ count: 'Số hiệp', work: 'Mỗi hiệp', rest: 'Nghỉ', gap: 'Gọi combo' }[name]}</span><div class="seg" data-name="${name}">${items.map(([v, l]) => `<button type="button" data-v="${v}" aria-pressed="${free[name] === v}">${l}</button>`).join('')}</div></div>`;
  const { body, close } = openSheet('Đồng hồ hiệp', `
    ${pick('count', [[1, '1'], [3, '3'], [4, '4'], [6, '6'], [8, '8'], [12, '12']])}
    ${pick('work', [[60, '1 phút'], [120, '2 phút'], [180, '3 phút']])}
    ${pick('rest', [[30, '30 giây'], [60, '1 phút'], [90, '1 phút rưỡi']])}
    ${pick('gap', [[0, 'Tắt'], [5, 'Chậm'], [3, 'Vừa'], [1.4, 'Nhanh']])}
    <p class="note">App chỉ gọi những đòn đã có trong lộ trình đến buổi hiện tại.</p>
    <button type="button" class="primary" data-start>Vào tập</button>`);
  body.onclick = (e) => {
    const b = e.target.closest('[data-v]');
    if (b) {
      const g = b.parentElement;
      free[g.dataset.name] = Number(b.dataset.v);
      g.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    }
    if (e.target.closest('[data-start]')) {
      close();
      openCoach({ blocks: [roundsBlock({ known, ...free })], onBlock: (_, secs) => {
        const min = Math.max(1, Math.round(secs / 60));
        store.addEntry({ type: 'box', title: `Đánh ${free.count} hiệp`, min, kcal: store.kcal(6, min) });
      } });
    }
  };
}

export function boxingView(root) {
  const now = sessionAt(load().pos).lessons?.map((l) => l.id) || [];
  root.innerHTML = `
    <div class="screen">
      <header class="top"><div><h1>Boxing</h1><small>16 bài, học lần lượt</small></div></header>
      <ol class="grid">${ORDER.map((id) => {
        const L = LESSONS[id];
        const n = store.checked(id).length;
        const state = n === L.checks.length ? 'Đạt' : now.includes(id) ? 'Đang học' : n ? `${n}/${L.checks.length}` : `Tuần ${L.week}`;
        return `<li><a href="#/boxing/${id}" class="${n === L.checks.length ? 'passed-tile' : ''} ${now.includes(id) ? 'now' : ''}"><i>${L.order}</i><span><b>${L.short}</b><small>${state}</small></span></a></li>`;
      }).join('')}</ol>
      <button type="button" class="primary" data-free>Đồng hồ hiệp và gọi combo</button>
    </div>`;
  root.onclick = (e) => { if (e.target.closest('[data-free]')) freeSheet(); };
  return () => { root.onclick = null; };
}

// ---- Chạy ----
const FORM = {
  walk: [['Đầu và lưng', 'Lưng thẳng, mắt nhìn xa khoảng 10 mét, vai thả lỏng.'], ['Tay', 'Gập nhẹ khuỷu, đánh tay ra trước ra sau theo nhịp chân.'], ['Chân', 'Gót chạm trước, lăn qua lòng bàn chân rồi đẩy bằng mũi.'], ['Nhịp', 'Nhanh tới mức thở mạnh hơn nhưng vẫn nói chuyện được.']],
  run: [['Đầu và lưng', 'Hơi ngả người từ cổ chân, không gập ở hông.'], ['Tay', 'Khuỷu gập vuông, tay đánh sát sườn, bàn tay thả lỏng.'], ['Chân', 'Bước ngắn, bàn chân rơi gần dưới người, tiếp đất nhẹ.'], ['Nhịp', 'Nói được câu ngắn là đúng. Không nói được thì chậm lại.']],
};
const RUN_CHOICES = [
  { run: 0, walk: 20, times: 1 }, { run: 0, walk: 30, times: 1 }, { run: 1, walk: 2, times: 7 }, { run: 2, walk: 2, times: 5 },
  { run: 3, walk: 1.5, times: 5 }, { run: 5, walk: 1, times: 4 }, { run: 20, walk: 0, times: 1 }, { run: 30, walk: 0, times: 1 },
];
export function runView(root) {
  const st = load();
  let next = Math.min(st.pos, TOTAL - 1);
  while (sessionAt(next).type !== 'run') next -= next === TOTAL - 1 ? 1 : -1;
  const s = sessionAt(next);
  let kind = s.run.run ? 'run' : 'walk';
  let i = 0;
  let chosen = s.run;
  root.innerHTML = `
    <div class="screen">
      <header class="top"><div><h1>Chạy</h1><small data-plan></small></div></header>
      <div class="seg" data-kind><button type="button" data-v="walk">Dáng đi</button><button type="button" data-v="run">Dáng chạy</button></div>
      <section class="stage"><canvas role="img" aria-label="Hình mẫu dáng đi và chạy"></canvas></section>
      <div class="card short" data-card></div>
      <div class="transport"><button type="button" data-act="prev" aria-label="Trước">‹</button><button type="button" class="play" data-act="pick">Đổi bài</button><button type="button" data-act="next" aria-label="Sau">›</button></div>
      <button type="button" class="primary" data-act="start"></button>
    </div>`;
  const $ = (q) => root.querySelector(q);
  const fig = new Figure($('canvas'), { motion: MOVES[kind].motion, leftHanded: false });
  fig.speed = 0.8;
  fig.play();
  const render = () => {
    const [t, x] = FORM[kind][i];
    $('[data-card]').innerHTML = `<p><b>${i + 1}/4 ${t}</b></p><p>${x}</p>`;
    $('[data-plan]').textContent = `${chosen === s.run ? `Tuần ${s.week}: ` : ''}${runLabel(chosen)}`;
    $('[data-act=start]').textContent = `Bắt đầu, ${minutes(runBlock(chosen).segments)} phút`;
    root.querySelectorAll('[data-kind] button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.v === kind));
  };
  root.onclick = (e) => {
    const v = e.target.closest('[data-kind] [data-v]')?.dataset.v;
    if (v) { kind = v; i = 0; fig.setMotion(MOVES[kind].motion); render(); }
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'prev') { i = (i + 3) % 4; render(); }
    if (a === 'next') { i = (i + 1) % 4; render(); }
    if (a === 'pick') {
      const all = [s.run, ...RUN_CHOICES];
      const { body, close } = openSheet('Chọn bài', `<ul class="rows">${all.map((r, n) => `<li><button type="button" class="line" data-n="${n}"><b>${n ? runLabel(r) : `Theo lộ trình: ${runLabel(r)}`}</b><em>${minutes(runBlock(r).segments)} phút</em></button></li>`).join('')}</ul><p class="note">Số phút đã gồm 5 phút khởi động và 5 phút thả lỏng.</p>`);
      body.onclick = (ev) => { const b = ev.target.closest('[data-n]'); if (b) { chosen = all[b.dataset.n]; close(); render(); } };
    }
    if (a === 'start') {
      openCoach({ blocks: [runBlock(chosen)], onBlock: (_, secs) => {
        // Đúng buổi chạy trong lộ trình thì tính vào buổi đó, còn lại ghi là buổi tập thêm.
        if (next === load().pos && chosen === s.run && !load().done.run) { store.markDone('run', true, secs); location.hash = '#/today'; return; }
        kmSheet(chosen, Math.max(1, Math.round(secs / 60)));
      } });
    }
  };
  render();
  return () => { fig.destroy(); root.onclick = null; };
}
function kmSheet(run, min) {
  const { body, close } = openSheet('Xong buổi chạy', `<p>${min} phút.</p><label class="field"><span>Quãng đường, km (nếu biết)</span><input inputmode="decimal" name="km" placeholder="ví dụ 3,5"></label><button type="button" class="primary" data-save>Lưu</button>`);
  body.querySelector('[data-save]').onclick = () => {
    store.addEntry({ type: 'run', title: runLabel(run), min, km: num(body.querySelector('[name=km]').value), kcal: burn({ type: 'run', run }, min) });
    close();
  };
}
