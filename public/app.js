'use strict';

const $ = (sel) => document.querySelector(sel);
const screens = ['boot', 'login', 'home', 'view', 'settings', 'editor'];
const editorForm = $('#editor-form');
const passwordForm = $('#password-form');

let notes = [];
let current = null; // catatan yang sedang dilihat / diedit
let screen = null;
let closing = false;

// ---------- util ----------
function show(name) {
  screen = name;
  screens.forEach((s) => { $(`#${s}`).hidden = s !== name; });
  window.scrollTo(0, 0);
}

let toastTimer;
function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('#toast').textContent = ''; }, 2500);
}

async function api(path, method = 'GET', body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.');
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const error = new Error(data?.message || 'Terjadi kesalahan');
    error.status = res.status;
    // Jangan tutup editor saat sesi habis, supaya tulisan tidak hilang
    if (res.status === 401 && !['login', 'editor'].includes(screen) && path !== '/auth/login') showLogin();
    throw error;
  }
  return data;
}

function confirmDialog(text, choices) {
  const dialog = $('#confirm');
  $('#confirm-text').textContent = text;
  dialog.returnValue = '';
  $('#confirm-actions').replaceChildren(...choices.map(({ label, value, style }) => {
    const button = document.createElement('button');
    button.textContent = label;
    button.className = style || '';
    button.onclick = () => dialog.close(value);
    return button;
  }));
  dialog.showModal();
  return new Promise((resolve) => {
    dialog.addEventListener('close', () => resolve(dialog.returnValue), { once: true });
  });
}

// Tanggal lokal perangkat (toISOString memakai UTC, bisa salah hari di WIB)
function today() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const formatDate = (iso) => new Date(`${iso}T00:00:00`)
  .toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text; // textContent: aman dari XSS
  if (className) node.className = className;
  return node;
}

// ---------- layar ----------
function showLogin() {
  notes = [];
  current = null;
  $('#note-list').replaceChildren();
  $('#view-title').textContent = '';
  $('#view-content').textContent = '';
  $('#login-form').reset();
  editorForm.reset();
  show('login');
}

const closeMenus = () => document.querySelectorAll('.menu').forEach((m) => m.remove());

async function showHome() {
  current = null;
  show('home');
  try {
    notes = await api('/notes');
    renderList();
  } catch (err) {
    if (err.status !== 401) toast(err.message);
  }
}

function renderList() {
  $('#empty').hidden = notes.length > 0;
  $('#note-list').replaceChildren(...notes.map((note) => {
    const item = el('li');
    const open = el('button', '', 'note-open');
    open.append(el('small', formatDate(note.date)), el('strong', note.title || 'Tanpa judul'), el('span', note.content.slice(0, 120)));
    open.onclick = () => { history.pushState({}, ''); showView(note); };

    const more = el('button', '⋮', 'more');
    more.setAttribute('aria-label', 'Menu catatan');
    more.onclick = (event) => {
      event.stopPropagation();
      const wasOpen = item.querySelector('.menu');
      closeMenus();
      if (wasOpen) return;
      const remove = el('button', 'Hapus', 'menu');
      remove.onclick = () => deleteNote(note);
      item.append(remove);
    };
    item.append(open, more);
    return item;
  }));
}

async function deleteNote(note) {
  closeMenus();
  const answer = await confirmDialog(`Hapus "${note.title || formatDate(note.date)}"? Catatan yang dihapus tidak bisa dikembalikan.`, [
    { label: 'Batal', value: 'cancel' },
    { label: 'Hapus', value: 'delete', style: 'danger' },
  ]);
  if (answer !== 'delete') return;
  try {
    await api(`/notes/${note.id}`, 'DELETE');
    toast('Catatan dihapus');
    await showHome();
  } catch (err) {
    toast(err.message);
  }
}

function showView(note) {
  current = note;
  $('#view-date').textContent = formatDate(note.date);
  $('#view-title').textContent = note.title || 'Tanpa judul';
  $('#view-content').textContent = note.content;
  show('view');
}

function showEditor(note) {
  current = note;
  editorForm.reset();
  editorForm.elements.date.value = note?.date || today();
  editorForm.elements.title.value = note?.title || '';
  editorForm.elements.content.value = note?.content || '';
  editorForm.querySelector('.error').textContent = '';
  show('editor');
  editorForm.elements.content.focus();
}

function openEditor(note) {
  history.pushState({}, '');
  showEditor(note);
}

let saving = false;
async function saveNote() {
  if (saving) return false;
  saving = true;
  $('#editor-save').disabled = true;
  const data = Object.fromEntries(new FormData(editorForm));
  try {
    current = await api(current ? `/notes/${current.id}` : '/notes', current ? 'PUT' : 'POST', data);
    toast('Catatan disimpan');
    return true;
  } catch (err) {
    editorForm.querySelector('.error').textContent = err.status === 401
      ? 'Sesi habis. Salin tulisanmu, lalu tutup dan login lagi.'
      : err.message;
    return false;
  } finally {
    saving = false;
    $('#editor-save').disabled = false;
  }
}

// Kembali ke daftar setelah editor/lihat ditutup
const goHome = () => { history.replaceState({}, ''); return showHome(); };

// Selalu tanya sebelum menutup catatan
async function closeEditor() {
  if (closing) return;
  closing = true;
  const answer = await confirmDialog('Simpan catatan ini?', [
    { label: 'Batal', value: 'cancel' },
    { label: 'Jangan simpan', value: 'discard' },
    { label: 'Simpan', value: 'save', style: 'primary' },
  ]);
  if (answer === 'discard' || (answer === 'save' && await saveNote())) await goHome();
  closing = false;
}

// ---------- event ----------
$('#login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const form = event.target;
  form.querySelector('.error').textContent = '';
  try {
    await api('/auth/login', 'POST', Object.fromEntries(new FormData(form)));
    form.reset();
    await showHome();
  } catch (err) {
    form.querySelector('.error').textContent = err.message;
  }
});

$('#logout').onclick = async () => {
  try {
    await api('/auth/logout', 'POST');
    showLogin();
  } catch (err) {
    toast(err.message);
  }
};

$('#new-note').onclick = () => openEditor(null);
$('#view-back').onclick = () => goHome();
$('#view-edit').onclick = () => openEditor(current);

// Klik dua kali (mouse) atau ketuk dua kali (layar sentuh)
let lastTap = 0;
$('#view-article').addEventListener('dblclick', () => { if (screen === 'view') openEditor(current); });
$('#view-article').addEventListener('pointerup', (event) => {
  if (event.pointerType !== 'touch') return;
  const now = Date.now();
  if (now - lastTap < 300) openEditor(current);
  lastTap = now;
});

$('#editor-close').onclick = closeEditor;
$('#editor-save').onclick = async () => {
  if (await saveNote()) { history.replaceState({}, ''); showView(current); }
};
editorForm.addEventListener('submit', (event) => event.preventDefault());

$('#open-settings').onclick = () => {
  history.pushState({}, '');
  passwordForm.reset();
  passwordForm.querySelector('.error').textContent = '';
  show('settings');
};
$('#settings-back').onclick = () => goHome();

passwordForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const error = passwordForm.querySelector('.error');
  error.textContent = '';
  const data = Object.fromEntries(new FormData(passwordForm));
  if (data.newPassword !== data.confirmPassword) {
    error.textContent = 'Ulangi password tidak sama';
    return;
  }
  try {
    const result = await api('/auth/password', 'PUT', data);
    toast(result.message);
    await goHome();
  } catch (err) {
    error.textContent = err.message;
  }
});

document.addEventListener('click', closeMenus);

// Tombol kembali di HP/browser
window.addEventListener('popstate', () => {
  if (screen === 'editor') {
    history.pushState({}, '');
    if (!$('#confirm').open) closeEditor();
    return;
  }
  if ($('#confirm').open) $('#confirm').close('cancel');
  if (screen === 'view' || screen === 'settings') showHome();
});

// Peringatan bawaan browser saat tab ditutup/refresh ketika masih menulis
window.addEventListener('beforeunload', (event) => {
  if (screen === 'editor') {
    event.preventDefault();
    event.returnValue = '';
  }
});

if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});

// ---------- kesiapan server & database ----------
// Server (Render) dan database (Neon) paket gratis bisa tidur; tunggu keduanya bangun.
const BOOT_LIMIT_MS = 120000;
const REQUEST_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 3000;

async function checkHealth() {
  try {
    const res = await fetch('/api/health', { cache: 'no-store', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
    const data = await res.json().catch(() => null);
    if (res.ok && data?.status === 'ok') return 'ok';
    return data?.database === 'down' ? 'database' : 'server';
  } catch {
    return 'server';
  }
}

async function waitUntilReady() {
  const deadline = Date.now() + BOOT_LIMIT_MS;
  while (Date.now() < deadline) {
    const status = await checkHealth();
    if (status === 'ok') return true;
    $('#boot-text').textContent = status === 'database'
      ? 'Server aktif. Menunggu database...'
      : 'Membangunkan server, bisa sekitar 1 menit...';
    await new Promise((resolve) => { setTimeout(resolve, RETRY_DELAY_MS); });
  }
  return false;
}

async function boot() {
  show('boot');
  $('#boot-retry').hidden = true;
  $('#boot-text').textContent = 'Menyambungkan ke server...';
  if (!(await waitUntilReady())) {
    $('#boot-text').textContent = 'Server belum bisa dihubungi. Periksa koneksi internet, lalu coba lagi.';
    $('#boot-retry').hidden = false;
    return;
  }
  try {
    await api('/auth/me');
    await showHome();
  } catch (err) {
    showLogin();
    if (err.status !== 401) toast(err.message);
  }
}

$('#boot-retry').onclick = boot;
boot();
