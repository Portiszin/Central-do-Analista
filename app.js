/* ===============================
   INDEXEDDB — MANUAIS
================================ */
const DB_NAME = "premium-manuals-db";
const STORE_NAME = "manuals";
let db = null;
let currentManual = null;
let lastManualURL = null;

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);

    request.onupgradeneeded = e => {
      const database = e.target.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "id" });
      }
    };

    request.onsuccess = e => {
      db = e.target.result;
      resolve(db);
    };

    request.onerror = () => reject("Erro ao abrir IndexedDB");
  });
}

function addManual(file) {
  if (!db) return;

  const record = {
    id: Date.now(),
    name: file.name,
    type: file.type || "application/octet-stream",
    blob: file,
    tags: activeTag ? [activeTag] : []
  };

  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).add(record);
  tx.oncomplete = () => loadManuals();
  tx.onerror = () => toast("Erro ao salvar manual");
}

function loadManuals() {
  if (!db) return;

  const list = document.getElementById("manuals-list");
  if (!list) return;

  list.innerHTML = "";

  const tx = db.transaction(STORE_NAME, "readonly");
  const store = tx.objectStore(STORE_NAME);

  store.openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if (!cursor) return;

    const item = cursor.value;
    const li = document.createElement("li");
    li.textContent = item.name;

    // ✅ PASSA O ELEMENTO
    li.onclick = () => selectManual(item, li);

    list.appendChild(li);
    cursor.continue();
  };
}

function selectManual(manual, element) {
  // ===== LIMPA URL ANTERIOR =====
  if (lastManualURL) {
    URL.revokeObjectURL(lastManualURL);
    lastManualURL = null;
  }

  currentManual = manual;

  // ===== FEEDBACK VISUAL NA LISTA =====
  document.querySelectorAll("#manuals-list li")
    .forEach(li => li.classList.remove("active"));

  if (element) element.classList.add("active");

  // ===== TOOLBAR =====
  const input = document.getElementById("manual-name");
  if (input) {
    input.value = manual.name;
    input.disabled = false;
  }

  // ===== VISIBILIDADE =====
  const empty   = document.getElementById("manual-empty");
  const actions = document.getElementById("manual-actions");
  const viewer  = document.getElementById("manual-viewer");

  if (empty) empty.style.display = "none";
  if (actions) actions.classList.remove("hidden");
  if (!viewer) return;

  // ===== LIMPA VIEWER =====
  viewer.innerHTML = "";

  const url = URL.createObjectURL(manual.blob);
  lastManualURL = url;

  // ===== PDF =====
  if (manual.type === "application/pdf") {
    const iframe = document.createElement("iframe");
    iframe.src = url;
    viewer.appendChild(iframe);
    return;
  }

  // ===== VIDEO =====
  if (manual.type.startsWith("video/")) {
    const video = document.createElement("video");
    video.src = url;
    video.controls = true;
    viewer.appendChild(video);
    return;
  }

  // ===== IMAGEM =====
  if (manual.type.startsWith("image/")) {
    const img = document.createElement("img");
    img.src = url;
    viewer.appendChild(img);
    return;
  }

  // ===== FALLBACK =====
  viewer.innerHTML = `
    <div class="placeholder">
      <i class="ph ph-file"></i>
      <p>Pré-visualização indisponível</p>
    </div>
  `;
}

function renameManual(newName) {
  if (!currentManual || !db) return;

  const name = newName.trim();
  if (!name) return;

  currentManual.name = name;

  const tx = db.transaction(STORE_NAME, "readwrite");
  tx.objectStore(STORE_NAME).put(currentManual);
  tx.oncomplete = () => loadManuals();
}

async function copyManualToClipboard() {
  if (!currentManual) return;

  // Se ClipboardItem não existir, cai direto no download
  if (!window.ClipboardItem || !navigator.clipboard) {
    fallbackDownloadManual();
    return;
  }

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        [currentManual.type]: currentManual.blob
      })
    ]);

    toast("Arquivo copiado para a área de transferência");
  } catch (err) {
    console.warn("Clipboard falhou, usando fallback", err);
    fallbackDownloadManual();
  }
}

function fallbackDownloadManual() {
  if (!currentManual) return;

  const url = URL.createObjectURL(currentManual.blob);
  const a = document.createElement("a");

  a.href = url;
  a.download = currentManual.name;
  document.body.appendChild(a);
  a.click();

  a.remove();
  URL.revokeObjectURL(url);

  toast("Clipboard indisponível — arquivo baixado");
}

/* ===============================
   INDEXEDDB — APPS
================================ */
const APPS_DB_NAME = "premium-apps-db";
const APPS_STORE = "apps";
let dbApps = null;
let currentApp = null;
let lastAppURL = null;

function openAppsDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(APPS_DB_NAME, 1);

    req.onupgradeneeded = e => {
      const d = e.target.result;
      if (!d.objectStoreNames.contains(APPS_STORE)) {
        d.createObjectStore(APPS_STORE, { keyPath: "id" });
      }
    };

    req.onsuccess = e => {
      dbApps = e.target.result;
      resolve(dbApps);
    };

    req.onerror = () => reject("Erro ao abrir Apps DB");
  });
}

function addApp(file) {
  if (!dbApps) return;

  const rec = {
    id: Date.now(),
    name: file.name,
    type: file.type || "application/octet-stream",
    blob: file
  };

  const tx = dbApps.transaction(APPS_STORE, "readwrite");
  tx.objectStore(APPS_STORE).add(rec);
  tx.oncomplete = () => loadApps();
  tx.onerror = () => toast("Erro ao salvar app");
}

function loadApps() {
  if (!dbApps) return;

  const list = document.getElementById("apps-list");
  if (!list) return;

  list.innerHTML = "";

  const tx = dbApps.transaction(APPS_STORE, "readonly");
  const store = tx.objectStore(APPS_STORE);

  store.openCursor().onsuccess = e => {
    const cursor = e.target.result;
    if (!cursor) return;

    const item = cursor.value;
    const li = document.createElement("li");
    li.textContent = item.name;

    // ✅ PASSA O ELEMENTO
    li.onclick = () => selectApp(item, li);

    list.appendChild(li);
    cursor.continue();
  };
}

function selectApp(app, element) {
  currentApp = app;

  document.querySelectorAll("#apps-list li")
    .forEach(li => li.classList.remove("active"));

  // ✅ PROTEÇÃO
  if (element) element.classList.add("active");

  const input = document.getElementById("app-name");
  input.value = app.name;
  input.disabled = false;

  const title = document.getElementById("app-title");
  const meta  = document.getElementById("app-meta");

  if (title) title.textContent = app.name;

  if (meta) {
    const sizeKb = Math.round(app.blob.size / 1024);
    meta.textContent = `${app.type || "desconhecido"} — ${sizeKb} KB`;
  }

  document.getElementById("app-empty").style.display = "none";
  document.getElementById("app-actions").classList.remove("hidden");
}

function renameApp(newName) {
  if (!currentApp || !dbApps) return;
  const name = newName.trim();
  if (!name) return;

  currentApp.name = name;
  const tx = dbApps.transaction(APPS_STORE, "readwrite");
  tx.objectStore(APPS_STORE).put(currentApp);
  tx.oncomplete = () => loadApps();
}

async function copyAppToClipboard() {
  if (!currentApp) return;

  if (!window.ClipboardItem || !navigator.clipboard) {
    fallbackDownloadApp();
    return;
  }

  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        [currentApp.type]: currentApp.blob
      })
    ]);

    toast("Arquivo copiado para a área de transferência");
  } catch (err) {
    console.warn("Clipboard falhou, usando fallback", err);
    fallbackDownloadApp();
  }
}

function fallbackDownloadApp() {
  if (!currentApp) return;

  const url = URL.createObjectURL(currentApp.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = currentApp.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);

  toast("Clipboard indisponível — arquivo baixado");
}

function downloadApp() {
  if (!currentApp) return;
  const url = URL.createObjectURL(currentApp.blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = currentApp.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/* ===============================
   NOTEPAD — localStorage
================================ */
let files = [];
let currentFile = null;
let activeTag = null;
// ===== AUTOSAVE / DIRTY STATE =====
let isDirty = false;
let autosaveTimer = null;

const STORAGE_KEY = "premium-notes-files";
const TAGS_KEY = "premium-tags";
const LAST_SECTION_KEY = "premium-last-section";

/* Elements */
const fileList = document.getElementById("file-list");
const editor = document.getElementById("editor");
// ===== AUTOSAVE LISTENER =====
editor?.addEventListener("input", () => {
  if (!currentFile) return;
  markUnsaved();
  scheduleAutoSave();
});
const emptyState = document.getElementById("empty-state");
const fileTitleInput = document.getElementById("current-file");
const tagsContainer = document.getElementById("tags-container");
const fileTagsContainer = document.getElementById("file-tags");

/* Utils */
const delay = (ms = 200) => new Promise(r => setTimeout(r, ms));

function saveFiles() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
}

// ===== DIRTY STATE VISUAL =====
function markUnsaved() {
  if (!currentFile) return;
  if (isDirty) return;

  isDirty = true;

  if (fileTitleInput && !fileTitleInput.value.startsWith("● ")) {
    fileTitleInput.value = "● " + currentFile.name;
  }
}

function markSaved() {
  if (!currentFile) return;
  isDirty = false;

  if (fileTitleInput) {
    fileTitleInput.value = currentFile.name;
  }
}

// ===== AUTOSAVE =====
function scheduleAutoSave() {
  if (!currentFile) return;

  clearTimeout(autosaveTimer);
  autosaveTimer = setTimeout(() => {
    if (!isDirty) return;

    currentFile.content = editor.value;
    saveFiles();
    markSaved();
  }, 1200); // 1.2s após parar de digitar
}

function loadFiles() {
  const data = localStorage.getItem(STORAGE_KEY);
  files = data ? JSON.parse(data) : [];
}

/* ===============================
   TAGS (GLOBAIS)
================================ */
const defaultTags = [
  "Falas prontas",
  "Informações",
  "Fechamento de chamados"
];

let tags = [];

function loadTags() {
  const stored = localStorage.getItem(TAGS_KEY);
  tags = stored ? JSON.parse(stored) : [...defaultTags];
  saveTags();
}

function saveTags() {
  localStorage.setItem(TAGS_KEY, JSON.stringify(tags));
}

function renderTags() {
  if (!tagsContainer) return;

  tagsContainer.innerHTML = "";

  tags.forEach(tag => {
    const btn = document.createElement("button");
    btn.className = "tag";
    btn.textContent = tag;

    if (activeTag === tag) btn.classList.add("active");

    btn.onclick = () => filterFilesByTag(tag);
    tagsContainer.appendChild(btn);
  });
}

/* ===============================
   FILES (NOTES)
================================ */
async function loadFileList(list = files) {
  await delay();
  if (!fileList) return;
  fileList.innerHTML = "";

  if (list.length === 0) {
    fileList.innerHTML = `<li style="opacity:.5">Nenhum arquivo</li>`;
    return;
  }

  list.forEach(file => {
    const li = document.createElement("li");
    li.textContent = file.name;

    if (currentFile && currentFile.id === file.id) {
      li.classList.add("active");
    }

    li.onclick = () => loadFile(file.id);
    fileList.appendChild(li);
  });
}

async function loadFile(id) {
  await delay();

  // 🔴 AUTO-SAVE antes de trocar de arquivo
  if (isDirty && currentFile) {
    currentFile.content = editor.value;
    saveFiles();
    markSaved();
  }

  currentFile = files.find(f => f.id === id);
  if (!currentFile) return;

  editor.value = currentFile.content;
  editor.style.display = "block";
  emptyState.style.display = "none";

  if (fileTitleInput) {
    fileTitleInput.value = currentFile.name;
    fileTitleInput.disabled = false;
  }

  renderFileTags();
  loadFileList();
}

async function saveFile() {
  if (!currentFile) return;

  await delay();
  currentFile.content = editor.value;
  saveFiles();

  toast("Arquivo salvo localmente");
  markSaved();
}

async function deleteFile() {
  if (!currentFile) return;

  await delay();
  files = files.filter(f => f.id !== currentFile.id);
  saveFiles();

  currentFile = null;
  isDirty = false;

  editor.style.display = "none";
  emptyState.style.display = "flex";

  if (fileTitleInput) {
    fileTitleInput.value = "Nenhum arquivo selecionado";
    fileTitleInput.disabled = true;
  }

  if (fileTagsContainer) fileTagsContainer.innerHTML = "";
  loadFileList();
}

async function createFile() {
  await delay();

  const newFile = {
    id: Date.now(),
    name: `Novo Arquivo ${files.length + 1}.md`,
    content: "",
    tags: activeTag ? [activeTag] : []
  };

  files.unshift(newFile);
  saveFiles();

  if (activeTag) filterFilesByTag(activeTag);
  else loadFileList();

  loadFile(newFile.id);
}

/* Rename current file */
function renameCurrentFile() {
  if (!currentFile) return;

  const newName = fileTitleInput.value.trim();
  if (!newName) {
    fileTitleInput.value = currentFile.name;
    return;
  }

  currentFile.name = newName;
  saveFiles();
  loadFileList();
}

if (fileTitleInput) {
  fileTitleInput.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      fileTitleInput.blur();
    }
    if (e.key === "Escape") {
      fileTitleInput.value = currentFile?.name || "";
      fileTitleInput.blur();
    }
  });

  fileTitleInput.addEventListener("blur", renameCurrentFile);
}

/* ===============================
   FILTRO POR TAG
================================ */
function filterFilesByTag(tag) {
  activeTag = activeTag === tag ? null : tag;
  renderTags();

  if (!activeTag) {
    loadFileList(files);
    return;
  }

  loadFileList(files.filter(f => f.tags && f.tags.includes(activeTag)));
}

/* ===============================
   TAGS DO ARQUIVO ATIVO
================================ */
function renderFileTags() {
  if (!fileTagsContainer) return;
  if (!currentFile) {
    fileTagsContainer.innerHTML = "";
    return;
  }

  fileTagsContainer.innerHTML = "";

  tags.forEach(tag => {
    const btn = document.createElement("button");
    btn.className = "tag";
    btn.textContent = tag;

    if (currentFile.tags && currentFile.tags.includes(tag)) {
      btn.classList.add("active");
    }

    btn.onclick = () => toggleFileTag(tag);
    fileTagsContainer.appendChild(btn);
  });
}

function toggleFileTag(tag) {
  if (!currentFile) return;

  if (!currentFile.tags) currentFile.tags = [];

  if (currentFile.tags.includes(tag)) {
    currentFile.tags = currentFile.tags.filter(t => t !== tag);
  } else {
    currentFile.tags.push(tag);
  }

  saveFiles();
  renderFileTags();

  if (activeTag) filterFilesByTag(activeTag);
}

/* ===============================
   RESET VIEWS (fix visibility bug)
================================ */
function resetManualView() {
  const empty = document.getElementById("manual-empty");
  const actions = document.getElementById("manual-actions");
  const viewer = document.getElementById("manual-viewer");
  const name = document.getElementById("manual-name");

  if (empty) empty.style.display = "flex";
  if (actions) actions.classList.add("hidden");
  if (viewer) viewer.innerHTML = "";
  if (lastManualURL) {
    try { URL.revokeObjectURL(lastManualURL); } catch(e) {}
    lastManualURL = null;
  }
  if (name) {
    name.value = "";
    name.disabled = true;
  }
  currentManual = null;
}

function resetAppView() {
  const empty = document.getElementById("app-empty");
  const actions = document.getElementById("app-actions");
  const name = document.getElementById("app-name");
  const title = document.getElementById("app-title");

  if (empty) empty.style.display = "flex";
  if (actions) actions.classList.add("hidden");

  if (name) {
    name.value = "Nenhum app selecionado";
    name.disabled = true;
  }

  if (title) title.textContent = "";

  currentApp = null;
}

/* ===============================
   NAV (SPA)
================================ */
function switchSection(section) {
  currentSection = section;

  document.querySelectorAll(".nav-actions li")
    .forEach(li => li.classList.remove("active"));

  document.querySelector(`[data-section="${section}"]`)
    ?.classList.add("active");

  document.querySelectorAll(".app-section")
    .forEach(sec => sec.classList.remove("active"));

  document.getElementById(`section-${section}`)
    ?.classList.add("active");

  document.querySelectorAll(".sidebar-section")
    .forEach(sb => sb.classList.remove("active"));

  document.getElementById(`sidebar-${section}`)
    ?.classList.add("active");

  // Reset other views explicitly to avoid multiple UIs showing
  if (section !== "manuals") resetManualView();
  if (section !== "apps") resetAppView();

  localStorage.setItem(LAST_SECTION_KEY, section);
}

/* ===============================
   TOAST
================================ */
function toast(message) {
  const el = document.createElement("div");
  el.textContent = message;

  Object.assign(el.style, {
    position: "fixed",
    bottom: "24px",
    right: "24px",
    background: "#2a2d34",
    color: "#fff",
    padding: "12px 16px",
    borderRadius: "10px",
    opacity: "0",
    transition: "0.2s",
    zIndex: 9999
  });

  document.body.appendChild(el);
  requestAnimationFrame(() => el.style.opacity = "1");

  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 200);
  }, 2000);
}

/* ===============================
   INIT
================================ */
loadFiles();
loadTags();
renderTags();
loadFileList();

const lastSection = localStorage.getItem(LAST_SECTION_KEY) || "notes";
switchSection(lastSection);

openDB().then(() => {
  loadManuals();
  // ensure manual view initial state
  resetManualView();
});
openAppsDB().then(() => {
  loadApps();
  resetAppView();
});

/* File inputs and name listeners (optional chaining safe) */
document
  .getElementById("manual-upload")
  ?.addEventListener("change", e => {
    const file = e.target.files?.[0];
    if (file) addManual(file);
    e.target.value = "";
  });

document
  .getElementById("manual-name")
  ?.addEventListener("blur", e => {
    renameManual(e.target.value);
  });

document
  .getElementById("app-upload")
  ?.addEventListener("change", e => {
    const file = e.target.files?.[0];
    if (file) addApp(file);
    e.target.value = "";
  });

document
  .getElementById("app-name")
  ?.addEventListener("blur", e => {
    renameApp(e.target.value);
  });

/* Keyboard shortcut save for notes */
document.addEventListener("keydown", e => {
  if (e.ctrlKey && e.key === "s") {
    e.preventDefault();
    saveFile();
  }
});