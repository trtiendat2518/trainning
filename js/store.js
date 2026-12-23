const KEY = 'trainning.v1';
const EMPTY = {
  leftHanded: false, voice: true, easy: true,
  checks: {}, pos: 0, done: {}, secs: 0,
  history: [], weights: [], goal: null, health: null,
};

export function load() {
  try {
    return { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY)) };
  } catch {
    return { ...EMPTY };
  }
}

export function save(change) {
  const next = { ...load(), ...change };
  localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

/** Ngày theo giờ máy, không theo UTC. */
export function today(d = new Date()) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export const checked = (id) => load().checks[id] || [];
export function setCheck(id, i, on) {
  const list = checked(id).filter((x) => x !== i);
  save({ checks: { ...load().checks, [id]: on ? [...list, i] : list } });
}

export function markDone(item, on = true, secs = 0) {
  const s = load();
  save({ done: { ...s.done, [item]: on }, secs: s.secs + secs });
}

export function addEntry(entry) {
  const id = Math.max(0, ...load().history.map((h) => h.id)) + 1;
  save({ history: [...load().history, { id, day: today(), ...entry }] });
  return id;
}
export const removeEntry = (id) => save({ history: load().history.filter((h) => h.id !== id) });

/** Lưu buổi theo lộ trình và chuyển sang buổi kế tiếp. */
export function finishSession(entry) {
  addEntry({ ...entry, plan: true });
  save({ pos: load().pos + 1, done: {}, secs: 0 });
}
export const jumpTo = (pos) => save({ pos: Math.max(pos, 0), done: {}, secs: 0 });

export function setWeight(day, kg) {
  const rest = load().weights.filter((w) => w.day !== day);
  save({ weights: (kg ? [...rest, { day, kg }] : rest).sort((a, b) => (a.day < b.day ? -1 : 1)) });
}
export const latestWeight = () => load().weights.at(-1)?.kg ?? null;

/** Trung bình các lần cân trong 7 ngày tính tới từng ngày. */
export function weekAverage(weights) {
  const at = (d) => Date.parse(`${d}T00:00:00Z`) / 864e5;
  return weights.map((w) => {
    const near = weights.filter((x) => at(x.day) <= at(w.day) && at(x.day) > at(w.day) - 7);
    return { day: w.day, kg: near.reduce((a, x) => a + x.kg, 0) / near.length };
  });
}

export const exportText = () => JSON.stringify({ app: 'trainning', version: 1, savedAt: new Date().toISOString(), data: load() }, null, 2);

export function importText(text) {
  let file;
  try { file = JSON.parse(text); } catch { throw new Error('File không đọc được.'); }
  const d = file?.data;
  if (file?.app !== 'trainning' || !d || !Array.isArray(d.history) || !Array.isArray(d.weights)) throw new Error('Đây không phải file sao lưu của app này.');
  const clean = { ...EMPTY };
  for (const k of Object.keys(EMPTY)) if (k in d) clean[k] = d[k];
  const day = /^\d{4}-\d{2}-\d{2}$/;
  clean.pos = Math.max(0, Math.floor(Number(clean.pos)) || 0);
  clean.history = clean.history.filter((h) => day.test(h?.day) && Number.isFinite(h.id))
    .map((h) => ({ id: h.id, day: h.day, type: h.type === 'run' ? 'run' : 'box', title: String(h.title || ''), min: Number(h.min) || 0, kcal: Number(h.kcal) || null, km: Number(h.km) || null, plan: Boolean(h.plan) }));
  clean.weights = clean.weights.filter((w) => day.test(w?.day) && Number(w.kg) > 0).map((w) => ({ day: w.day, kg: Number(w.kg) }));
  localStorage.setItem(KEY, JSON.stringify(clean));
}

/** Calo ước tính = MET x cân nặng x giờ. */
export function kcal(met, mins) {
  const kg = latestWeight();
  return kg ? Math.round((met * kg * mins) / 60) : null;
}
