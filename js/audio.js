import { load } from './store.js';

let ctx = null;
let voice = null;

/** Phải gọi trong lúc người dùng chạm vào màn hình, iOS mới cho phát tiếng. */
export function unlock() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    // Kiểu "playback" để vẫn nghe được khi gạt nút im lặng (Safari hỗ trợ thì mới có).
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch { ctx = null; }
  speak(' ');
}

export function hasVietnamese() {
  return Boolean(window.speechSynthesis?.getVoices().some((v) => v.lang.startsWith('vi')));
}

const EN = [['một', 'one'], ['hai', 'two'], ['ba', 'three'], ['bốn', 'four'], ['năm', 'five'], ['sáu', 'six']];
export function toEnglish(text) {
  const words = text.toLowerCase().split(/[\s,]+/).filter(Boolean);
  const out = words.map((w) => EN.find(([v]) => v === w)?.[1]);
  return out.length && out.every(Boolean) ? out.join(' ') : null;
}

export function speak(text) {
  const synth = window.speechSynthesis;
  if (!synth || !load().voice) return;
  let line = text;
  voice ??= synth.getVoices().find((v) => v.lang.startsWith('vi')) || null;
  // Máy không có giọng Việt: số vẫn đọc được bằng tiếng Anh, câu khác thì chỉ kêu bíp.
  if (!voice && text.trim() && !/^\d+$/.test(text)) {
    line = toEnglish(text);
    if (!line) { beep(660, 0.12); return; }
  }
  synth.cancel();
  const u = new SpeechSynthesisUtterance(line);
  u.lang = voice ? voice.lang : 'en-US';
  if (voice) u.voice = voice;
  u.rate = 1.1;
  if (!text.trim()) u.volume = 0;
  synth.speak(u);
}

export function hush() { window.speechSynthesis?.cancel(); }

function tone(freq, at, dur, gain, type = 'sine') {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(ctx.destination);
  o.start(at);
  o.stop(at + dur);
}

export function beep(freq = 880, dur = 0.15) {
  if (ctx) tone(freq, ctx.currentTime, dur, 0.35, 'triangle');
}

/** Chuông võ đài. */
export function bell(times = 1) {
  if (!ctx) return;
  for (let i = 0; i < times; i++) {
    const at = ctx.currentTime + i * 0.35;
    [[820, 0.4], [1230, 0.25], [1980, 0.16], [2760, 0.08]].forEach(([f, g]) => tone(f, at, 1.3, g));
  }
}

/** Báo còn 10 giây. */
export function clap() {
  if (!ctx) return;
  for (let i = 0; i < 3; i++) tone(1500, ctx.currentTime + i * 0.13, 0.06, 0.4, 'square');
}
