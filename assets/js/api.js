/* Meet&Eat dukandar app · shared helpers */

const API = (window.FOODRUSH_API || '').replace(/\/$/, '');
const TOKEN_KEY = 'meetneat_token';

const getToken = () => localStorage.getItem(TOKEN_KEY) || '';
const setToken = (t) => localStorage.setItem(TOKEN_KEY, t);
const clearToken = () => localStorage.removeItem(TOKEN_KEY);

async function api(path, options = {}) {
  const headers = { 'content-type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.authorization = 'Bearer ' + token;

  const res = await fetch(API + path, { ...options, headers });
  let body = {};
  try {
    body = await res.json();
  } catch {
    body = { ok: false, error: 'Server se jawab nahi aaya.' };
  }
  if (!res.ok || !body.ok) {
    const err = new Error(body.error || 'Kuch masla ho gaya.');
    err.status = res.status;
    throw err;
  }
  return body.data;
}

const money = (n) => 'Rs ' + Number(n || 0).toLocaleString('en-PK');

const esc = (s) =>
  String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

const PLACEHOLDER =
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#f4ece0"/><circle cx="60" cy="60" r="26" fill="none" stroke="#d9c9b4" stroke-width="2.5"/><path d="M60 34v52M34 60h52" stroke="#e6d9c8" stroke-width="2"/></svg>`
  );

const timeAgo = (iso) => {
  const d = new Date(iso);
  const mins = Math.round((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return 'abhi';
  if (mins < 60) return mins + ' min pehle';
  if (mins < 1440) return Math.round(mins / 60) + ' ghante pehle';
  return d.toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
};

let toastTimer;
function toast(msg, bad) {
  let t = $('.toast');
  if (!t) {
    t = document.createElement('div');
    t.className = 'toast';
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.classList.toggle('bad', !!bad);
  requestAnimationFrame(() => t.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}
