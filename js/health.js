// App web không được đọc Apple Health trực tiếp, nên nhờ app Phím tắt (Shortcuts) làm cầu nối.
export const READ = 'Trainning Doc';
export const WRITE = { box: 'Trainning Boxing', run: 'Trainning Chay' };

export const shortcutUrl = (name, text) => `shortcuts://run-shortcut?name=${encodeURIComponent(name)}${text ? `&input=text&text=${encodeURIComponent(text)}` : ''}`;

const value = (text, keys) => text.match(new RegExp(`(?:${keys})\\s*[=:]\\s*([\\d.,\\s]*\\d)`, 'i'))?.[1].replace(/\s/g, '');

/** Đọc chuỗi dạng "buoc=8234; km=5,2; kg=72,4". Thiếu mục nào thì bỏ qua mục đó. */
export function parseHealth(text) {
  const out = {};
  const steps = value(text, 'buoc|bước|steps');
  if (steps) out.steps = Math.round(parseFloat(/^\d{1,3}([.,]\d{3})+$/.test(steps) ? steps.replace(/[.,]/g, '') : steps.replace(',', '.')));
  for (const k of ['km', 'kg']) {
    const v = value(text, k);
    if (v) out[k] = Math.round(parseFloat(v.replace(',', '.')) * 100) / 100;
  }
  if (out.kg && (out.kg < 25 || out.kg > 350)) delete out.kg;
  return Object.keys(out).length ? out : null;
}
