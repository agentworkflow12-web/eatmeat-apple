/* ==========================================================================
   Meet&Eat · Dukandar app logic
   Single page app: auth, dashboard, orders, menu, settings, invoice printing.
   ========================================================================== */

const state = {
  shop: null,
  view: 'dashboard',
  products: [],
  orders: [],
  stats: null,
  filter: 'all',
  loading: false,
};

const fld = (form, key) => (form.elements[key] ? form.elements[key].value : '');

const ICON = {
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M20 7 9 18l-5-5"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  bike: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M8.5 17.5h7l-2-9h-3"/></svg>',
  print: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M7 9V4h10v5"/><rect x="4" y="9" width="16" height="7" rx="2"/><path d="M7 16h10v4H7z"/></svg>',
  call: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 5 5L14 13l5 2v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 3 6.2 2 2 0 0 1 5 4z"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 20h4L20 8l-4-4L4 16z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.5M12 16.4v.2"/></svg>',
};

/* ------------------------------------------------------------------ auth */

function showAuth() {
  $('#authScreen').hidden = false;
  $('#appShell').hidden = true;
  $('#tabbar').hidden = true;
}

function showApp() {
  $('#authScreen').hidden = true;
  $('#appShell').hidden = false;
  $('#tabbar').hidden = false;
  renderChip();
  go('dashboard');
}

$$('.tabs button').forEach((b) =>
  b.addEventListener('click', () => {
    $$('.tabs button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    const reg = b.dataset.tab === 'register';
    $('#loginForm').hidden = reg;
    $('#registerForm').hidden = !reg;
    $('#authTitle').textContent = reg ? 'Naya store register karein' : 'Khush aamdeed';
    $('#authSub').textContent = reg
      ? 'Do minute mein account ban jayega. Baad mein menu add karein.'
      : 'Apna number aur password daal kar andar aayein.';
  })
);

$('#loginForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#loginBtn');
  const fd = new FormData(e.target);
  btn.disabled = true;
  btn.textContent = 'Andar aa rahe hain…';
  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ phone: fd.get('phone'), password: fd.get('password') }),
    });
    setToken(data.token);
    state.shop = data.shop;
    showApp();
    toast('Khush aamdeed, ' + data.shop.name);
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Andar aayein';
  }
});

$('#registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const btn = $('#registerBtn');
  const fd = new FormData(e.target);
  btn.disabled = true;
  btn.textContent = 'Register ho raha hai…';
  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(Object.fromEntries(fd.entries())),
    });
    setToken(data.token);
    state.shop = data.shop;
    showApp();
    toast('Store ban gaya. Ab menu add karein.');
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Store register karein';
  }
});

$('#logoutBtn').addEventListener('click', () => {
  clearToken();
  state.shop = null;
  state.orders = [];
  state.products = [];
  showAuth();
  toast('Logout ho gaya');
});

/* ------------------------------------------------------------------ shell */

function renderChip() {
  const s = state.shop;
  if (!s) return;
  const ok = s.status === 'approved';
  $('#shopChip').innerHTML = `
    <div class="av">${esc((s.name || 'F').trim().charAt(0).toUpperCase())}</div>
    <div style="min-width:0">
      <div class="nm">${esc(s.name)}</div>
      <div class="st ${ok ? 'ok' : 'wait'}"><i></i>${ok ? 'Live' : s.status === 'pending' ? 'Approval baqi' : s.status}</div>
    </div>`;
}

const TITLES = {
  dashboard: ['Dashboard', 'Aaj ka kaam aik nazar mein'],
  orders: ['Orders', 'Naye order sab se upar'],
  menu: ['Menu', 'Yahi list website pe nazar aati hai'],
  settings: ['Settings', 'Dukan ki tafseel aur delivery'],
};

function go(view) {
  state.view = view;
  $$('.nav-item[data-view]').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  $$('.tabbar button').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
  const [t, sub] = TITLES[view] || ['', ''];
  $('#viewTitle').textContent = t;
  $('#viewSub').textContent = sub;
  render();
}

$$('.nav-item[data-view], .tabbar button[data-view]').forEach((b) =>
  b.addEventListener('click', () => go(b.dataset.view))
);

function render() {
  const box = $('#view');
  const top = $('#topActions');
  top.innerHTML = '';

  if (state.view === 'dashboard') return renderDashboard(box);
  if (state.view === 'orders') return renderOrders(box, top);
  if (state.view === 'menu') return renderMenu(box, top);
  if (state.view === 'settings') return renderSettings(box);
}

function pendingNotice() {
  if (!state.shop || state.shop.status !== 'pending') return '';
  return `<div class="notice wait">${ICON.alert}
    <span><b>Store approve hone ka intezaar hai.</b> Aap menu add kar sakte hain, lekin website pe tab nazar aayega jab approve hoga.</span></div>`;
}

/* ------------------------------------------------------------- dashboard */

async function renderDashboard(box) {
  box.innerHTML = `
    ${pendingNotice()}
    <div class="stats" id="statRow">
      <div class="skeleton" style="height:96px"></div>
      <div class="skeleton" style="height:96px"></div>
      <div class="skeleton" style="height:96px"></div>
      <div class="skeleton" style="height:96px"></div>
    </div>
    <div class="card">
      <div class="card-head"><h2>Naye orders</h2><button class="btn ghost sm" data-goto="orders">Sab dekhein</button></div>
      <div class="card-body" id="recentOrders"><div class="skeleton" style="height:70px"></div></div>
    </div>`;

  try {
    const [stats, orders] = await Promise.all([api('/api/stats'), api('/api/orders')]);
    state.stats = stats;
    state.orders = orders;
    updateBadges();

    $('#statRow').innerHTML = `
      <div class="stat hot">
        <span class="lbl">Aaj ki sale</span>
        <span class="val">${money(stats.today_revenue)}</span>
        <span class="foot">${stats.today_orders} order aaj</span>
      </div>
      <div class="stat">
        <span class="lbl">Chal rahe orders</span>
        <span class="val">${stats.live_orders}</span>
        <span class="foot">pending + delivery</span>
      </div>
      <div class="stat">
        <span class="lbl">Menu items</span>
        <span class="val">${stats.products}</span>
        <span class="foot">${state.shop.is_open ? 'Store khula hai' : 'Store band hai'}</span>
      </div>
      <div class="stat">
        <span class="lbl">Kul sale</span>
        <span class="val">${money(stats.lifetime_revenue)}</span>
        <span class="foot">${stats.completed_orders} mukammal order</span>
      </div>`;

    const recent = orders.slice(0, 4);
    $('#recentOrders').innerHTML = recent.length
      ? recent.map((o) => orderCard(o, true)).join('')
      : `<div class="empty"><h3>Abhi koi order nahi</h3><p>Jaise hi koi order karega, yahan nazar aayega.</p></div>`;
  } catch (e) {
    $('#statRow').innerHTML = `<div class="notice bad">${ICON.alert}<span>${esc(e.message)}</span></div>`;
    $('#recentOrders').innerHTML = '';
  }
}

/* ---------------------------------------------------------------- orders */

const FILTERS = [
  ['all', 'Sab'],
  ['pending', 'Naye'],
  ['accepted', 'Confirm'],
  ['delivering', 'Raste mein'],
  ['completed', 'Mukammal'],
  ['cancelled', 'Cancel'],
];

async function renderOrders(box, top) {
  top.innerHTML = `<button class="btn ghost sm" id="refreshOrders">Refresh</button>`;
  $('#refreshOrders').addEventListener('click', () => loadOrders(true));

  box.innerHTML = `
    <div class="seg" id="orderFilters">
      ${FILTERS.map(
        ([k, label]) => `<button data-filter="${k}" aria-pressed="${state.filter === k}">${label}</button>`
      ).join('')}
    </div>
    <div id="orderList"><div class="skeleton" style="height:110px"></div></div>`;

  $$('#orderFilters button').forEach((b) =>
    b.addEventListener('click', () => {
      state.filter = b.dataset.filter;
      $$('#orderFilters button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      paintOrders();
    })
  );

  await loadOrders();
}

async function loadOrders(showToast) {
  try {
    state.orders = await api('/api/orders');
    paintOrders();
    updateBadges();
    if (showToast) toast('Orders update ho gaye');
  } catch (e) {
    $('#orderList').innerHTML = `<div class="notice bad">${ICON.alert}<span>${esc(e.message)}</span></div>`;
  }
}

function paintOrders() {
  const list = $('#orderList');
  if (!list) return;
  const items = state.filter === 'all' ? state.orders : state.orders.filter((o) => o.status === state.filter);
  list.innerHTML = items.length
    ? items.map((o) => orderCard(o)).join('')
    : `<div class="empty"><h3>Is list mein kuch nahi</h3><p>Filter badal kar dekhein.</p></div>`;
}

const NEXT_STEP = {
  pending: [['accepted', 'Order qabool karein', 'accent'], ['rejected', 'Reject', 'ghost']],
  accepted: [['delivering', 'Raste mein bhej dein', 'accent'], ['cancelled', 'Cancel', 'ghost']],
  delivering: [['completed', 'Deliver ho gaya', 'accent']],
  completed: [],
  cancelled: [],
  rejected: [],
};

function orderCard(o, compact) {
  const steps = NEXT_STEP[o.status] || [];
  return `
    <div class="order" data-order="${o.id}">
      <div class="order-top">
        <div>
          <div class="order-no">${esc(o.order_no)} · ${timeAgo(o.created_at)}</div>
          <div class="order-who">${esc(o.customer_name)}</div>
          <div style="font-size:12.5px;color:var(--muted-2)">${esc(o.customer_phone)}</div>
        </div>
        <div style="text-align:right">
          <div class="order-total">${money(o.total)}</div>
          <span class="chip ${o.status}"><i></i>${statusLabel(o.status)}</span>
        </div>
      </div>
      ${
        compact
          ? ''
          : `<div class="order-items">
              ${(o.items || []).map((i) => `<div><span>${esc(i.name)} × ${i.qty}</span><span>${money(i.line_total)}</span></div>`).join('')}
            </div>
            <div class="order-meta">
              <span>${esc(o.customer_address)}</span>
              ${o.notes ? `<span>Hidayat: ${esc(o.notes)}</span>` : ''}
              <span>Cash on delivery · ${o.delivery_fee ? 'Delivery ' + money(o.delivery_fee) : 'Free delivery'}</span>
            </div>`
      }
      <div class="order-actions">
        ${steps
          .map(
            ([status, label, kind]) =>
              `<button class="btn ${kind === 'accent' ? 'accent' : 'ghost'} sm" data-set="${status}" data-id="${o.id}">${label}</button>`
          )
          .join('')}
        <button class="btn ghost sm" data-invoice="${o.id}">${ICON.print} Invoice</button>
        <a class="btn ghost sm" href="tel:${esc(o.customer_phone)}">${ICON.call} Call</a>
      </div>
    </div>`;
}

const statusLabel = (s) =>
  ({ pending: 'Naya', accepted: 'Confirm', delivering: 'Raste mein', completed: 'Mukammal', cancelled: 'Cancel', rejected: 'Reject' }[s] || s);

document.addEventListener('click', async (e) => {
  const goto = e.target.closest('[data-goto]');
  if (goto) return go(goto.dataset.goto);

  const set = e.target.closest('[data-set]');
  if (set) {
    const id = set.dataset.id;
    const status = set.dataset.set;
    if (status === 'rejected' || status === 'cancelled') {
      if (!confirm('Pakka ' + (status === 'rejected' ? 'reject' : 'cancel') + ' karna hai?')) return;
    }
    set.disabled = true;
    try {
      await api('/api/orders/' + id, { method: 'PATCH', body: JSON.stringify({ status }) });
      toast('Order ' + statusLabel(status));
      await loadOrders();
      if (state.view === 'dashboard') render();
    } catch (err) {
      toast(err.message, true);
      set.disabled = false;
    }
    return;
  }

  const inv = e.target.closest('[data-invoice]');
  if (inv) return openInvoice(inv.dataset.invoice);
});

function updateBadges() {
  const n = state.orders.filter((o) => o.status === 'pending').length;
  ['#navBadge', '#tabBadge'].forEach((sel) => {
    const el = $(sel);
    if (!el) return;
    el.textContent = n;
    el.hidden = !n;
  });
}

/* ------------------------------------------------------------------ menu */

async function renderMenu(box, top) {
  top.innerHTML = `<button class="btn accent sm" id="addItem">${ICON.plus} Item add karein</button>`;
  $('#addItem').addEventListener('click', () => openProduct(null));

  box.innerHTML = `
    ${pendingNotice()}
    <div class="card">
      <div class="card-head">
        <h2>Menu items</h2>
        <span style="font-size:12.5px;color:var(--muted-2)" id="menuCount"></span>
      </div>
      <div class="card-body" id="prodList"><div class="skeleton" style="height:80px"></div></div>
    </div>`;

  try {
    state.products = await api('/api/products');
    paintProducts();
  } catch (e) {
    $('#prodList').innerHTML = `<div class="notice bad">${ICON.alert}<span>${esc(e.message)}</span></div>`;
  }
}

function paintProducts() {
  const list = $('#prodList');
  if (!list) return;
  const limit = (state.shop && state.shop.product_limit) || 20;
  $('#menuCount').textContent = state.products.length + ' / ' + limit + ' items';
  if (!state.products.length) {
    list.innerHTML = `<div class="empty"><h3>Menu khali hai</h3><p>Pehla item add karein, wo foran website pe chala jayega.</p>
      <button class="btn accent sm" id="emptyAdd">${ICON.plus} Item add karein</button></div>`;
    const b = $('#emptyAdd');
    if (b) b.addEventListener('click', () => openProduct(null));
    return;
  }
  list.innerHTML = state.products
    .map(
      (p) => `
      <div class="prod">
        <img class="prod-img" src="${esc(p.image_url || PLACEHOLDER)}" alt="" onerror="this.src='${PLACEHOLDER}'" />
        <div class="prod-main">
          <b>${esc(p.name)}</b>
          <span>${esc(p.category || 'Menu')}${p.description ? ' · ' + esc(p.description).slice(0, 44) : ''}</span>
        </div>
        <div class="prod-price">${money(p.price)}</div>
        <button class="switch" role="switch" aria-checked="${p.is_available}" data-toggle="${p.id}" aria-label="Available"></button>
        <button class="icon-btn" data-edit="${p.id}" aria-label="Edit">${ICON.edit}</button>
        <button class="icon-btn danger" data-del="${p.id}" aria-label="Delete">${ICON.trash}</button>
      </div>`
    )
    .join('');
}

document.addEventListener('click', async (e) => {
  const t = e.target.closest('[data-toggle]');
  if (t) {
    const id = t.dataset.toggle;
    const now = t.getAttribute('aria-checked') === 'true';
    t.setAttribute('aria-checked', String(!now));
    try {
      await api('/api/products/' + id, { method: 'PATCH', body: JSON.stringify({ is_available: !now }) });
      toast(!now ? 'Item available hai' : 'Item chhupa diya');
    } catch (err) {
      t.setAttribute('aria-checked', String(now));
      toast(err.message, true);
    }
    return;
  }

  const ed = e.target.closest('[data-edit]');
  if (ed) {
    const p = state.products.find((x) => x.id === ed.dataset.edit);
    if (p) openProduct(p);
    return;
  }

  const del = e.target.closest('[data-del]');
  if (del) {
    if (!confirm('Item delete karna hai?')) return;
    try {
      await api('/api/products/' + del.dataset.del, { method: 'DELETE' });
      state.products = state.products.filter((x) => x.id !== del.dataset.del);
      paintProducts();
      toast('Item delete ho gaya');
    } catch (err) {
      toast(err.message, true);
    }
  }
});

/* ------------------------------------------------------------ photos */

async function compressImage(file, maxW, quality) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxW / bitmap.width);
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, w, h);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/jpeg', quality));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return { base64: btoa(bin), mime: 'image/jpeg', bytes: bytes.length };
}

/* Shrinks on the device until it is small enough, so a menu photo costs
   tens of kilobytes instead of megabytes. */
async function uploadPhoto(file) {
  let maxW = 1000;
  let quality = 0.78;
  let last = null;
  for (let i = 0; i < 4; i++) {
    last = await compressImage(file, maxW, quality);
    if (last.bytes < 600000) break;
    maxW = Math.round(maxW * 0.78);
    quality = Math.max(0.5, quality - 0.08);
  }
  if (!last || last.bytes >= 690000) throw new Error('Photo bohat bari hai. Doosri photo try karein.');
  return api('/api/upload', { method: 'POST', body: JSON.stringify({ data: last.base64, mime: last.mime }) });
}

function setPhotoPreview(url, bytes) {
  const prev = $('#pPreview');
  if (prev) {
    prev.src = url || '';
    prev.hidden = !url;
  }
  const clear = $('#pClear');
  if (clear) clear.hidden = !url;
  const label = $('#pFileLabel');
  if (label) label.textContent = url ? 'Photo badlein' : 'Photo chunein';
  const hint = $('#pUploadHint');
  if (hint) hint.textContent = url
    ? 'Photo lag gayi' + (bytes ? ' (' + Math.round(bytes / 1024) + ' KB)' : '')
    : 'Photo device se chunein. App khud chhoti kar ke bhejti hai.';
}

function openProduct(p) {
  const form = $('#productForm');
  form.reset();
  form.elements.item_id.value = p ? p.id : '';
  $('#pmTitle').textContent = p ? 'Item edit karein' : 'Naya item';
  if (p) {
    form.elements.name.value = p.name || '';
    form.elements.price.value = p.price || '';
    form.elements.compare_price.value = p.compare_price || '';
    form.elements.category.value = p.category || '';
    form.elements.description.value = p.description || '';
    form.elements.image_url.value = p.image_url || '';
  }
  setPhotoPreview(p ? p.image_url : '', 0);
  const cats = [...new Set(state.products.map((x) => x.category).filter(Boolean))];
  $('#catList').innerHTML = cats.map((c) => `<option value="${esc(c)}"></option>`).join('');
  openModal('productModal');
  setTimeout(() => form.name.focus(), 120);
}

$('#productForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  const btn = $('#pSave');
  const id = fld(form, 'item_id');
  const payload = {
    name: fld(form, 'name').trim(),
    price: Number(fld(form, 'price') || 0),
    compare_price: fld(form, 'compare_price') ? Number(fld(form, 'compare_price')) : null,
    category: fld(form, 'category').trim(),
    description: fld(form, 'description').trim(),
    image_url: fld(form, 'image_url').trim(),
  };
  btn.disabled = true;
  btn.textContent = 'Save ho raha hai…';
  try {
    if (id) {
      await api('/api/products/' + id, { method: 'PATCH', body: JSON.stringify(payload) });
      toast('Item update ho gaya');
    } else {
      await api('/api/products', { method: 'POST', body: JSON.stringify(payload) });
      toast('Item add ho gaya, website pe live');
    }
    closeModal('productModal');
    state.products = await api('/api/products');
    paintProducts();
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save karein';
  }
});

/* photo pickers */
document.addEventListener('change', async (e) => {
  const input = e.target;
  if (input.id !== 'pfile' && input.id !== 'sbannerFile') return;
  const file = input.files && input.files[0];
  if (!file) return;

  const btn = input.closest('.upload-btn');
  const label = btn ? btn.querySelector('span') : null;
  const before = label ? label.textContent : '';
  if (btn) btn.classList.add('busy');
  if (label) label.textContent = 'Bhej rahe hain…';

  try {
    const res = await uploadPhoto(file);
    if (input.id === 'pfile') {
      $('#productForm').elements.image_url.value = res.url;
      setPhotoPreview(res.url, res.bytes);
    } else {
      const form = $('#shopForm');
      if (form) form.elements.banner_url.value = res.url;
      const prev = $('#bannerPreview');
      if (prev) {
        prev.src = res.url;
        prev.hidden = false;
      }
      if (label) label.textContent = 'Banner badlein';
    }
    toast('Photo upload ho gayi');
  } catch (err) {
    toast(err.message, true);
    if (label) label.textContent = before;
  } finally {
    if (btn) btn.classList.remove('busy');
    input.value = '';
  }
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('#pClear')) return;
  $('#productForm').elements.image_url.value = '';
  setPhotoPreview('', 0);
});

/* -------------------------------------------------------------- settings */

function renderSettings(box) {
  const s = state.shop;
  box.innerHTML = `
    ${pendingNotice()}
    <div class="card">
      <div class="card-head"><h2>Dukan ki tafseel</h2></div>
      <div class="card-body">
        <form id="shopForm">
          <div class="field"><label for="sname">Dukan ka naam</label><input id="sname" name="name" value="${esc(s.name)}" required /></div>
          <div class="field"><label for="stagline">Tagline</label><input id="stagline" name="tagline" value="${esc(s.tagline || '')}" placeholder="Misal: Dum pukht biryani, roz taaza" /></div>
          <div class="grid-2">
            <div class="field"><label for="sphone">Dukan ka number</label><input id="sphone" name="phone" value="${esc(s.phone || '')}" /></div>
            <div class="field"><label for="swhats">WhatsApp</label><input id="swhats" name="whatsapp" value="${esc(s.whatsapp || '')}" /></div>
          </div>
          <div class="grid-2">
            <div class="field"><label for="scity">Shehar</label><input id="scity" name="city" value="${esc(s.city || '')}" /></div>
            <div class="field"><label for="sprep">Tayyari ka waqt</label><input id="sprep" name="prep_time" value="${esc(s.prep_time || '')}" placeholder="25 min" /></div>
          </div>
          <div class="field"><label for="saddr">Pata</label><textarea id="saddr" name="address">${esc(s.address || '')}</textarea></div>
          <div class="grid-2">
            <div class="field"><label for="sfee">Delivery charges (Rs)</label><input id="sfee" name="delivery_fee" inputmode="numeric" value="${s.delivery_fee || 0}" /><span class="hint">0 matlab free delivery</span></div>
            <div class="field"><label for="smin">Minimum order (Rs)</label><input id="smin" name="min_order" inputmode="numeric" value="${s.min_order || 0}" /><span class="hint">0 matlab koi limit nahi</span></div>
          </div>
          <div class="field">
            <label>Banner photo</label>
            <img id="bannerPreview" class="banner-prev" alt="" src="${esc(s.banner_url || '')}" ${s.banner_url ? '' : 'hidden'} />
            <div class="upload-row">
              <label class="upload-btn" for="sbannerFile">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M4 17l5-5 4 4 3-2 4 4"/></svg>
                <span>${s.banner_url ? 'Banner badlein' : 'Banner chunein'}</span>
                <input id="sbannerFile" type="file" accept="image/*" hidden />
              </label>
            </div>
            <input type="hidden" name="banner_url" value="${esc(s.banner_url || '')}" />
            <span class="hint">Website pe store ke oopar ye photo dikhti hai.</span>
          </div>
          <button class="btn accent" type="submit" id="saveShop">Save karein</button>
        </form>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Dukan khuli hai?</h2></div>
      <div class="card-body" style="display:flex;align-items:center;justify-content:space-between;gap:14px">
        <div>
          <b style="font-size:14.5px">${s.is_open ? 'Abhi khuli hai' : 'Abhi band hai'}</b>
          <p style="font-size:12.5px;color:var(--muted-2);margin-top:3px">Band karne pe koi naya order nahi aayega.</p>
        </div>
        <button class="switch" id="openSwitch" role="switch" aria-checked="${s.is_open}" aria-label="Dukan khuli hai"></button>
      </div>
    </div>

    <div class="card">
      <div class="card-head"><h2>Aap ka public page</h2></div>
      <div class="card-body">
        <p style="font-size:13px;color:var(--muted);word-break:break-all">${esc(publicUrl())}</p>
        <a class="btn ghost sm" style="margin-top:12px" href="${esc(publicUrl())}" target="_blank" rel="noopener">Website pe dekhein</a>
        ${s.status !== 'approved' ? '<p style="font-size:12px;color:var(--gold);margin-top:10px">Approve hone ke baad ye page live hoga.</p>' : ''}
      </div>
    </div>`;

  $('#shopForm').addEventListener('submit', saveShop);
  $('#openSwitch').addEventListener('click', toggleOpen);
}

function publicUrl() {
  const base = (window.FOODRUSH_SITE || 'https://foodrush.pages.dev').replace(/\/$/, '');
  return base + '/store.html?s=' + (state.shop ? state.shop.slug : '');
}

async function saveShop(e) {
  e.preventDefault();
  const btn = $('#saveShop');
  const form = e.target;
  const payload = {
    name: fld(form, 'name').trim(),
    tagline: fld(form, 'tagline').trim(),
    phone: fld(form, 'phone').trim(),
    whatsapp: fld(form, 'whatsapp').trim(),
    city: fld(form, 'city').trim(),
    address: fld(form, 'address').trim(),
    prep_time: fld(form, 'prep_time').trim(),
    delivery_fee: Number(fld(form, 'delivery_fee') || 0),
    min_order: Number(fld(form, 'min_order') || 0),
    banner_url: fld(form, 'banner_url').trim(),
  };
  btn.disabled = true;
  btn.textContent = 'Save ho raha hai…';
  try {
    const data = await api('/api/shop', { method: 'PATCH', body: JSON.stringify(payload) });
    state.shop = data.shop;
    renderChip();
    toast('Tafseel save ho gayi');
  } catch (err) {
    toast(err.message, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Save karein';
  }
}

async function toggleOpen() {
  const sw = $('#openSwitch');
  const next = sw.getAttribute('aria-checked') !== 'true';
  sw.setAttribute('aria-checked', String(next));
  try {
    const data = await api('/api/shop', { method: 'PATCH', body: JSON.stringify({ is_open: next }) });
    state.shop = data.shop;
    renderChip();
    toast(next ? 'Dukan khul gayi' : 'Dukan band kar di');
    renderSettings($('#view'));
  } catch (err) {
    sw.setAttribute('aria-checked', String(!next));
    toast(err.message, true);
  }
}

/* --------------------------------------------------------------- invoice */

function receiptHTML(o) {
  const shop = state.shop || o.shop || {};
  return `
    <div class="receipt">
      <div class="receipt-top">
        <h3>${esc(shop.name || 'Meet&Eat')}</h3>
        <div style="font-size:11.5px;color:var(--muted);margin-top:3px">${esc(shop.address || '')}</div>
        <div style="font-size:11.5px;color:var(--muted)">${esc(shop.phone || '')}</div>
        <div class="no">${esc(o.order_no)}</div>
      </div>
      <div style="padding:12px 0;border-bottom:1px dashed var(--line-strong)">
        <div class="receipt-line" style="border:0;padding:3px 0"><span style="color:var(--muted-2)">Customer</span><span>${esc(o.customer_name)}</span></div>
        <div class="receipt-line" style="border:0;padding:3px 0"><span style="color:var(--muted-2)">Phone</span><span>${esc(o.customer_phone)}</span></div>
        <div class="receipt-line" style="border:0;padding:3px 0"><span style="color:var(--muted-2)">Pata</span><span style="text-align:right;max-width:58%">${esc(o.customer_address)}</span></div>
        <div class="receipt-line" style="border:0;padding:3px 0"><span style="color:var(--muted-2)">Tareekh</span><span>${new Date(o.created_at).toLocaleString('en-PK', { dateStyle: 'medium', timeStyle: 'short' })}</span></div>
      </div>
      <div style="padding:9px 0">
        ${(o.items || [])
          .map(
            (i) => `<div class="receipt-line"><span>${esc(i.name)} <span style="color:var(--muted-2);font-size:11.5px">× ${i.qty}</span></span><span>${money(i.line_total)}</span></div>`
          )
          .join('')}
      </div>
      <div class="receipt-line" style="border:0"><span>Subtotal</span><span>${money(o.subtotal)}</span></div>
      <div class="receipt-line" style="border:0"><span>Delivery</span><span>${o.delivery_fee ? money(o.delivery_fee) : 'Free'}</span></div>
      <div class="receipt-total"><span>Total</span><span>${money(o.total)}</span></div>
      <div class="receipt-foot">Cash on delivery · Shukriya!<br />Meet&Eat</div>
    </div>`;
}

async function openInvoice(id) {
  let o = state.orders.find((x) => x.id === id);
  if (!o) {
    try {
      o = await api('/api/orders/' + id);
    } catch (e) {
      return toast(e.message, true);
    }
  }
  const html = receiptHTML(o);
  $('#invoiceBox').innerHTML = html;
  $('#printRoot').innerHTML = html;
  openModal('invoiceModal');
}

$('#printBtn').addEventListener('click', () => window.print());

/* ---------------------------------------------------------------- modals */

function openModal(id) {
  $('#' + id).classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  $('#' + id).classList.remove('open');
  document.body.style.overflow = '';
}
document.addEventListener('click', (e) => {
  const c = e.target.closest('[data-close]');
  if (c) closeModal(c.dataset.close);
  if (e.target.classList.contains('modal')) {
    e.target.classList.remove('open');
    document.body.style.overflow = '';
  }
});

/* ------------------------------------------------------------------- pwa */

let installEvent = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  const b = $('#installBtn');
  if (b) b.hidden = false;
});

const installBtn = $('#installBtn');
if (installBtn)
  installBtn.addEventListener('click', async () => {
    if (!installEvent) return toast('Browser ke menu se "Add to Home screen" chunein');
    installEvent.prompt();
    const res = await installEvent.userChoice;
    if (res.outcome === 'accepted') {
      toast('App install ho gaya');
      installBtn.hidden = true;
    }
    installEvent = null;
  });

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

/* ------------------------------------------------------------------ boot */

(async function boot() {
  if (!getToken()) return showAuth();
  try {
    const data = await api('/api/me');
    state.shop = data.shop;
    showApp();
  } catch (e) {
    if (e.status === 401) clearToken();
    showAuth();
  }
})();
