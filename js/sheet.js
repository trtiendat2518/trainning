/** Popup trượt từ dưới lên. Trả về phần thân và hàm đóng. */
export function openSheet(title, html, onClose) {
  const d = document.createElement('dialog');
  d.className = 'sheet';
  d.innerHTML = `<div class="panel"><header><h2>${title}</h2><button type="button" class="link" data-close>Đóng</button></header><div class="body">${html}</div></div>`;
  document.body.append(d);
  const close = () => d.close();
  d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-close]')) close(); });
  addEventListener('hashchange', close);
  d.addEventListener('close', () => {
    removeEventListener('hashchange', close);
    d.remove();
    onClose?.();
  });
  d.showModal();
  return { body: d.querySelector('.body'), close };
}

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const vn = (n, digits = 1) => n.toLocaleString('vi-VN', { maximumFractionDigits: digits });
export const num = (text) => { const n = parseFloat(String(text).trim().replace(',', '.')); return Number.isFinite(n) ? n : null; };
