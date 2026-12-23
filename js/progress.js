import { TOTAL, WEEKS, sessionAt } from './program.js';
import * as store from './store.js';
import { openSheet, esc, num, vn } from './sheet.js';
import { parseHealth, shortcutUrl, READ, WRITE } from './health.js';

const { load, today } = store;
const dateOf = (day) => new Date(`${day}T00:00:00`);
const nice = (day) => dateOf(day).toLocaleDateString('vi-VN', { weekday: 'long', day: 'numeric', month: 'numeric', year: 'numeric' });
const short = (day) => dateOf(day).toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric' });

let month = null;

export function progressView(root) {
  const refresh = () => progressView(root);
  const st = load();
  const now = new Date();
  month ??= new Date(now.getFullYear(), now.getMonth(), 1);
  const y = month.getFullYear();
  const m = month.getMonth();
  const byDay = {};
  for (const h of st.history) (byDay[h.day] ??= []).push(h);
  const days = new Date(y, m + 1, 0).getDate();
  const lead = (new Date(y, m, 1).getDay() + 6) % 7;
  const prefix = store.today(month).slice(0, 8);
  const inMonth = st.history.filter((h) => h.day.startsWith(prefix));
  const trained = new Set(inMonth.map((h) => h.day)).size;
  const mins = inMonth.reduce((a, h) => a + h.min, 0);
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, i) => {
    const d = i - lead + 1;
    if (d < 1 || d > days) return '<span></span>';
    const day = `${prefix}${String(d).padStart(2, '0')}`;
    const list = byDay[day] || [];
    const has = (t) => list.some((h) => h.type === t);
    const what = [has('box') && 'boxing', has('run') && 'đi chạy'].filter(Boolean).join(' và ');
    return `<button type="button" data-day="${day}" class="${list.length ? 'trained' : ''} ${day === today() ? 'today' : ''} ${day > today() ? 'future' : ''}" ${day === today() ? 'aria-current="date"' : ''} aria-label="Ngày ${d}${what ? `, đã tập ${what}` : ''}">${d}<i>${has('box') ? '<u class="box"></u>' : ''}${has('run') ? '<u class="run"></u>' : ''}</i></button>`;
  }).join('');
  const kg = store.latestWeight();
  const first = st.weights[0]?.kg;
  const pct = Math.round((Math.min(st.pos, TOTAL) / TOTAL) * 100);
  const h = st.health;

  root.innerHTML = `
    <div class="screen">
      <header class="top"><div><h1>Tiến độ</h1><small>Tuần ${sessionAt(st.pos).week}/${WEEKS}, xong ${Math.min(st.pos, TOTAL)}/${TOTAL} buổi</small></div></header>
      <div class="bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Lộ trình"><i style="transform:scaleX(${pct / 100})"></i></div>
      <section class="calendar">
        <header><button type="button" data-act="prev" aria-label="Tháng trước">‹</button><b>Tháng ${m + 1}, ${y}</b><button type="button" data-act="next" aria-label="Tháng sau">›</button></header>
        <div class="cal-grid names">${['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((n) => `<span>${n}</span>`).join('')}</div>
        <div class="cal-grid days">${cells}</div>
        <p class="legend"><u class="box"></u>Boxing <u class="run"></u>Đi/chạy <span>${trained ? `${trained} ngày, ${mins} phút` : 'Chưa có buổi nào'}</span></p>
      </section>
      <div class="tiles">
        <button type="button" data-act="weight"><small>Cân nặng</small><b>${kg ? `${vn(kg)} kg` : 'Nhập'}</b><small>${kg && first !== kg ? `${kg < first ? 'giảm' : 'tăng'} ${vn(Math.abs(kg - first))} kg` : kg ? 'lần đầu' : 'cân buổi sáng'}</small></button>
        <button type="button" data-act="health"><small>Apple Health</small><b>${h?.steps ? vn(h.steps, 0) : 'Kết nối'}</b><small>${h?.steps ? `bước, ${short(h.day)}` : 'qua Phím tắt'}</small></button>
        <button type="button" data-act="backup"><small>Dữ liệu</small><b>Sao lưu</b><small>xuất, nhập</small></button>
      </div>
    </div>`;

  root.onclick = (e) => {
    const day = e.target.closest('[data-day]')?.dataset.day;
    if (day) daySheet(day, refresh);
    const a = e.target.closest('[data-act]')?.dataset.act;
    if (a === 'prev' || a === 'next') { month = new Date(y, m + (a === 'next' ? 1 : -1), 1); refresh(); }
    if (a === 'weight') weightSheet(refresh);
    if (a === 'health') healthSheet(refresh);
    if (a === 'backup') backupSheet(refresh);
  };
  return () => { root.onclick = null; month = null; };
}

function daySheet(day, refresh) {
  const { body, close } = openSheet(nice(day), '', refresh);
  const render = () => {
    const list = load().history.filter((h) => h.day === day);
    const w = load().weights.find((x) => x.day === day);
    body.innerHTML = `
      ${list.length ? `<ul class="rows">${list.map((h) => `<li><div><b>${esc(h.title)}</b><p>${[`${h.min} phút`, h.km && `${vn(h.km, 2)} km, ${pace(h)}`, h.kcal && `khoảng ${h.kcal} kcal`].filter(Boolean).join(', ')}</p></div><button type="button" class="small" data-del="${h.id}">Xoá</button></li>`).join('')}</ul>` : '<p>Chưa có buổi tập nào trong ngày này.</p>'}
      ${w ? `<p>Cân nặng: <b>${vn(w.kg)} kg</b></p>` : ''}
      ${day > today() ? '' : `<h3>Ghi thêm buổi tập ngoài app</h3>
      <div class="seg" data-type><button type="button" data-v="box" aria-pressed="true">Boxing</button><button type="button" data-v="run" aria-pressed="false">Đi/chạy</button></div>
      <label class="field"><span>Số phút</span><input inputmode="numeric" name="min" placeholder="ví dụ 30"></label>
      <button type="button" class="primary" data-add>Ghi lại</button>`}`;
  };
  let type = 'box';
  body.onclick = (e) => {
    const del = e.target.closest('[data-del]');
    if (del) {
      // Bấm lần hai mới xoá, tránh chạm nhầm.
      if (del.dataset.sure) { store.removeEntry(Number(del.dataset.del)); render(); } else { del.dataset.sure = 1; del.textContent = 'Xoá thật?'; }
    }
    const v = e.target.closest('[data-v]');
    if (v) { type = v.dataset.v; body.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-pressed', b === v)); }
    if (e.target.closest('[data-add]')) {
      const min = Math.round(num(body.querySelector('[name=min]').value) || 0);
      if (min < 1) { body.querySelector('[name=min]').focus(); return; }
      store.addEntry({ day, type, title: type === 'run' ? 'Đi/chạy' : 'Boxing', min, kcal: store.kcal(type === 'run' ? 5 : 5.5, min) });
      close();
    }
  };
  render();
}
function pace(h) {
  const s = Math.round((h.min * 60) / h.km);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} mỗi km`;
}

// ---- Cân nặng ----
function chart(weights, goal) {
  const W = 330;
  const H = 170;
  const pad = { l: 34, r: 12, t: 10, b: 22 };
  const time = (d) => dateOf(d).getTime();
  const vals = weights.map((w) => w.kg).concat(goal || []);
  let lo = Math.floor(Math.min(...vals) - 0.5);
  let hi = Math.ceil(Math.max(...vals) + 0.5);
  if (hi - lo < 4) hi = lo + 4;
  const t0 = time(weights[0].day);
  const span = Math.max(time(weights.at(-1).day) - t0, 864e5 * 6);
  const x = (d) => pad.l + ((time(d) - t0) / span) * (W - pad.l - pad.r);
  const yy = (v) => pad.t + ((hi - v) / (hi - lo)) * (H - pad.t - pad.b);
  const ticks = [lo, (lo + hi) / 2, hi];
  const avg = store.weekAverage(weights);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ cân nặng">
    ${ticks.map((v) => `<line class="gridline" x1="${pad.l}" x2="${W - pad.r}" y1="${yy(v)}" y2="${yy(v)}"/><text x="${pad.l - 6}" y="${yy(v) + 4}" text-anchor="end">${vn(v)}</text>`).join('')}
    ${goal ? `<line class="goal" x1="${pad.l}" x2="${W - pad.r}" y1="${yy(goal)}" y2="${yy(goal)}"/><text x="${W - pad.r}" y="${yy(goal) - 5}" text-anchor="end">Mục tiêu ${vn(goal)}</text>` : ''}
    <polyline class="avg" points="${avg.map((w) => `${x(w.day).toFixed(1)},${yy(w.kg).toFixed(1)}`).join(' ')}"/>
    ${weights.map((w) => `<circle class="pt" cx="${x(w.day).toFixed(1)}" cy="${yy(w.kg).toFixed(1)}" r="4"/>`).join('')}
    <line class="cursor" y1="${pad.t}" y2="${H - pad.b}" visibility="hidden"/>
    <text x="${pad.l}" y="${H - 5}">${short(weights[0].day)}</text>${weights.length > 1 ? `<text x="${x(weights.at(-1).day)}" y="${H - 5}" text-anchor="end">${short(weights.at(-1).day)}</text>` : ''}
  </svg><p class="readout" data-read>Chấm: từng lần cân. Đường: trung bình 7 ngày.</p>`;
}

function weightSheet(refresh) {
  const { body } = openSheet('Cân nặng', '', refresh);
  let all = false;
  const render = () => {
    const { weights, goal } = load();
    const from = store.today(new Date(Date.now() - 90 * 864e5));
    const recent = weights.filter((w) => w.day >= from);
    const shown = recent.length ? recent : weights;
    body.innerHTML = `
      ${shown.length ? chart(shown, goal) : '<p>Cân vào buổi sáng, sau khi đi vệ sinh, trước khi ăn. Mỗi tuần 2-3 lần là đủ.</p>'}
      <div class="pair">
        <label class="field"><span>Hôm nay, kg</span><input inputmode="decimal" name="kg" placeholder="ví dụ 72,4" value="${weights.find((w) => w.day === today())?.kg.toString().replace('.', ',') || ''}"></label>
        <label class="field"><span>Mục tiêu, kg</span><input inputmode="decimal" name="goal" placeholder="không bắt buộc" value="${goal ? String(goal).replace('.', ',') : ''}"></label>
      </div>
      <p class="error" data-error></p>
      <button type="button" class="primary" data-save>Lưu</button>
      ${weights.length ? `<button type="button" class="link" data-all>${all ? 'Ẩn bảng số' : 'Xem bảng số'}</button>` : ''}
      ${all ? `<table><tr><th>Ngày</th><th>Cân</th><th>TB 7 ngày</th></tr>${store.weekAverage(weights).map((a, i) => `<tr><td>${short(a.day)}</td><td>${vn(weights[i].kg)}</td><td>${vn(a.kg)}</td></tr>`).reverse().join('')}</table>` : ''}
      <p class="note">Cân nặng lên xuống 1-2 kg trong ngày là bình thường, nên nhìn đường trung bình. Giảm 0,5 kg mỗi tuần là nhịp dễ giữ.</p>`;
    const svg = body.querySelector('.chart');
    if (!svg) return;
    const avg = store.weekAverage(weights);
    const move = (e) => {
      const box = svg.getBoundingClientRect();
      const px = ((e.clientX - box.left) / box.width) * 330;
      const pts = [...svg.querySelectorAll('.pt')];
      const i = pts.reduce((b, p, n) => (Math.abs(p.getAttribute('cx') - px) < Math.abs(pts[b].getAttribute('cx') - px) ? n : b), 0);
      const c = svg.querySelector('.cursor');
      c.setAttribute('x1', pts[i].getAttribute('cx'));
      c.setAttribute('x2', pts[i].getAttribute('cx'));
      c.setAttribute('visibility', 'visible');
      const w = shown[i];
      body.querySelector('[data-read]').textContent = `${short(w.day)}: ${vn(w.kg)} kg, trung bình 7 ngày ${vn(avg.find((a) => a.day === w.day).kg)} kg`;
    };
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointermove', move);
  };
  body.onclick = (e) => {
    if (e.target.closest('[data-all]')) { all = !all; render(); }
    if (!e.target.closest('[data-save]')) return;
    const text = body.querySelector('[name=kg]').value.trim();
    const kg = num(text);
    const goal = num(body.querySelector('[name=goal]').value);
    const bad = (v) => v !== null && (v < 25 || v > 350);
    if (bad(kg) || bad(goal) || (text && kg === null)) { body.querySelector('[data-error]').textContent = 'Số kg chưa đúng, hãy nhập lại.'; return; }
    if (kg) store.setWeight(today(), kg);
    store.save({ goal });
    render();
  };
  render();
}

// ---- Apple Health ----
function healthSheet(refresh) {
  const h = load().health;
  const { body } = openSheet('Apple Health', `
    <p>Apple không cho app web đọc Health trực tiếp, nên đi qua app <b>Phím tắt</b> của iPhone.</p>
    <p data-now>${h ? `Lần cuối ${short(h.day)}: ${[h.steps && `${vn(h.steps, 0)} bước`, h.km && `${vn(h.km, 2)} km`, h.kg && `${vn(h.kg)} kg`].filter(Boolean).join(', ')}` : 'Chưa có số liệu.'}</p>
    <div class="actions"><a class="second" href="${shortcutUrl(READ)}">1. Đọc Health</a><button type="button" class="primary" data-paste>2. Dán số liệu</button></div>
    <label class="field"><span>Không dán được thì giữ vào ô này, chọn Dán</span><input name="raw" placeholder="buoc=8234; km=5,2; kg=72,4"></label>
    <p class="error" data-error></p>
    <details><summary>Tạo phím tắt đọc số liệu (làm một lần)</summary><ol class="steps">
      <li>Mở app <b>Phím tắt</b>, bấm <b>+</b>, đặt tên đúng là <b>${READ}</b>.</li>
      <li>Thêm tác vụ <b>Tìm mẫu sức khoẻ</b> (Find Health Samples): loại <b>Số bước</b>, ngày bắt đầu là <b>hôm nay</b>. Thêm <b>Tính thống kê</b> (Calculate Statistics), chọn <b>Tổng</b>.</li>
      <li>Làm lại như trên với <b>Quãng đường đi bộ + chạy bộ</b>, đơn vị km.</li>
      <li>Thêm <b>Tìm mẫu sức khoẻ</b> với loại <b>Cân nặng</b>, sắp xếp mới nhất trước, giới hạn 1 mục.</li>
      <li>Thêm tác vụ <b>Văn bản</b>: <b>buoc=</b>[tổng bước]<b>; km=</b>[tổng km]<b>; kg=</b>[cân nặng]. Phần trong ngoặc vuông là biến chọn từ các bước trên.</li>
      <li>Thêm <b>Sao chép vào bảng nhớ tạm</b>. Chạy thử và cho phép truy cập Sức khoẻ.</li></ol></details>
    <details><summary>Tạo phím tắt ghi buổi tập (không bắt buộc)</summary><ol class="steps">
      <li>Tạo phím tắt tên <b>${WRITE.box}</b>, thêm tác vụ <b>Ghi bài tập</b> (Log Workout), loại <b>Boxing</b>.</li>
      <li>Ở ô thời lượng, chọn biến <b>Đầu vào phím tắt</b>, đơn vị phút.</li>
      <li>Nhân đôi, đặt tên <b>${WRITE.run}</b>, đổi loại thành <b>Chạy bộ</b>.</li>
      <li>Sau mỗi buổi, bấm <b>Ghi vào Apple Health</b> ở màn Hôm nay.</li></ol></details>
    <p class="note">Tên tác vụ có thể khác đôi chút tuỳ phiên bản iOS. Tìm theo tên tiếng Anh trong ngoặc nếu không thấy.</p>`, refresh);
  const take = (text) => {
    const got = parseHealth(text);
    if (!got) { body.querySelector('[data-error]').textContent = 'Chưa thấy số liệu. Hãy chạy phím tắt trước rồi dán lại.'; return; }
    store.save({ health: { day: today(), ...got } });
    if (got.kg) store.setWeight(today(), got.kg);
    body.querySelector('[data-error]').textContent = '';
    body.querySelector('[data-now]').textContent = `Đã nhận: ${[got.steps && `${vn(got.steps, 0)} bước`, got.km && `${vn(got.km, 2)} km`, got.kg && `${vn(got.kg)} kg`].filter(Boolean).join(', ')}`;
  };
  body.querySelector('[data-paste]').onclick = async () => {
    try { take(await navigator.clipboard.readText()); } catch { body.querySelector('[data-error]').textContent = 'Safari chưa cho dán tự động. Hãy dán vào ô bên dưới.'; body.querySelector('[name=raw]').focus(); }
  };
  body.querySelector('[name=raw]').oninput = (e) => { if (e.target.value.includes('=')) take(e.target.value); };
}

// ---- Sao lưu ----
function backupSheet(refresh) {
  const { body } = openSheet('Sao lưu', `
    <p>Dữ liệu chỉ nằm trên máy này. Xoá app là mất, nên thỉnh thoảng hãy lưu một file vào Tệp hoặc iCloud.</p>
    <button type="button" class="primary" data-out>Xuất file sao lưu</button>
    <label class="second file">Nhập từ file<input type="file" accept="application/json,.json" hidden></label>
    <p class="error" data-error></p><p class="note">Nhập file sẽ thay toàn bộ dữ liệu đang có trên máy này.</p>`, refresh);
  const msg = (t) => { body.querySelector('[data-error]').textContent = t; };
  body.querySelector('[data-out]').onclick = async () => {
    const file = new File([store.exportText()], `trainning-${today()}.json`, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  };
  let pending = null;
  body.querySelector('input').onchange = async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    pending = await f.text();
    e.target.value = '';
    msg('');
    const old = body.querySelector('[data-yes]');
    old?.remove();
    body.querySelector('.file').insertAdjacentHTML('afterend', `<button type="button" class="primary warn" data-yes>Thay dữ liệu bằng ${esc(f.name)}</button>`);
    body.querySelector('[data-yes]').onclick = (ev) => {
      try { store.importText(pending); ev.target.remove(); msg('Đã nhập xong.'); } catch (err) { ev.target.remove(); msg(err.message); }
    };
  };
}
