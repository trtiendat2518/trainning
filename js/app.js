import { LESSONS } from './lessons.js';
import { lessonView } from './lesson-view.js';
import { todayView, boxingView, runView } from './views.js';
import { progressView } from './progress.js';

const root = document.getElementById('view');
const views = { today: todayView, boxing: boxingView, run: runView, progress: progressView };
let leave = null;

function route() {
  leave?.();
  const [, tab, id] = location.hash.split('/');
  const name = views[tab] ? tab : 'today';
  const lesson = name === 'boxing' && LESSONS[id];
  document.body.classList.toggle('full', Boolean(lesson));
  document.querySelectorAll('.tabs a').forEach((a) => {
    if (a.hash === `#/${name}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
  leave = lesson ? lessonView(root, id) : views[name](root);
}

addEventListener('hashchange', route);
// Mở lại app sang ngày mới thì cập nhật ngày, trừ khi đang mở popup hoặc đang tập.
let day = new Date().toDateString();
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible' || document.querySelector('dialog') || day === new Date().toDateString()) return;
  day = new Date().toDateString();
  route();
});
window.speechSynthesis?.getVoices();
route();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch((err) => console.warn('Chưa bật được chế độ offline', err));
