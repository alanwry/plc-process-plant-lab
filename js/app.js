/**
 * PLC Process Plant Lab — Main Application Controller
 */

import { PLC_VENDORS, getVendor, resolveAddrTokens } from './plc-vendors.js';
import { CURRICULUM_MODULES } from './curriculum-data.js';
import { DEBUG_CASES } from './debug-cases.js';
import { renderLadderSVG, setLadderRenderStyle } from './ladder-renderer.js';
import { mountLadderSim, stopLadderSim, setLadderSimScenario } from './ladder-sim.js';
import { mountPlantSim, stopPlantSim } from './plant-sim.js';
import { mountAnalogPid } from './analog-pid.js';
import { mountCommsLab } from './comms-lab.js';
import { mountWiringLab } from './wiring-lab.js';
import { mountExamCheatSheet } from './exam-cheatsheet.js';
import { mountPlatformCatalog } from './platform-catalog.js';
import { mountLadderEditor, stopLadderEditor } from './ladder-editor.js';
import { renderModuleVisual } from './module-visuals.js';
import { OFFICIAL_REFERENCES, GLOSSARY_TERMS, getReferencesByIds } from './references-data.js';

const STORAGE_KEY = 'plc_process_plant_lab_v1';

const defaultProgress = {
  vendor: 'mitsubishi',
  doneModules: [],
  solvedDebug: [],
};

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultProgress };
    const parsed = JSON.parse(raw);
    const validModIds = new Set(CURRICULUM_MODULES.map((m) => m.id));
    const validDbgIds = new Set(DEBUG_CASES.map((c) => c.id));
    return {
      vendor: PLC_VENDORS[parsed.vendor] ? parsed.vendor : 'mitsubishi',
      doneModules: Array.isArray(parsed.doneModules) ? parsed.doneModules.filter((id) => validModIds.has(id)) : [],
      solvedDebug: Array.isArray(parsed.solvedDebug) ? parsed.solvedDebug.filter((id) => validDbgIds.has(id)) : [],
    };
  } catch {
    return { ...defaultProgress };
  }
}

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState.progress));
  } catch {
    // ignore storage quota errors
  }
}

const appState = {
  view: 'home',
  activeModuleId: CURRICULUM_MODULES[0].id,
  moduleStageFilter: 'ALL', // 'ALL' | 'Fondasi' | 'Basic' | 'Menengah'
  activeLang: 'ld', // 'ld' | 'st' | 'fbd'
  activeDebugId: DEBUG_CASES[0].id,
  glossaryCategory: 'ALL',
  progress: loadProgress(),
};

const mainContent = document.getElementById('mainContent');
const vendorSelect = document.getElementById('vendorSelect');
const sidebar = document.getElementById('sidebar');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');
const toastStack = document.getElementById('toastStack');
const shortcutModal = document.getElementById('shortcutModal');

export function showToast(msg) {
  if (!toastStack) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.textContent = msg;
  toastStack.appendChild(el);
  setTimeout(() => {
    el.remove();
  }, 2700);
}

function resolveRungs(rungs, vendorId) {
  return rungs.map((r) => ({
    ...r,
    comment: r.comment ? resolveAddrTokens(r.comment, vendorId) : r.comment,
    elements: (r.elements || []).map((el) => {
      if (el.type === 'BRANCH') {
        return {
          ...el,
          top: el.top.map((c) => ({ ...c, addr: resolveAddrTokens(c.addr, vendorId) })),
          bottom: el.bottom.map((c) => ({ ...c, addr: resolveAddrTokens(c.addr, vendorId) })),
        };
      }
      return {
        ...el,
        addr: resolveAddrTokens(el.addr, vendorId),
        sub: el.sub ? resolveAddrTokens(el.sub, vendorId) : undefined,
      };
    }),
  }));
}

function updateChrome() {
  const v = getVendor(appState.progress.vendor);
  setLadderRenderStyle(v.id);
  vendorSelect.value = v.id;

  const totalMods = CURRICULUM_MODULES.length;
  const doneCount = appState.progress.doneModules.length;
  const dbgCount = appState.progress.solvedDebug.length;
  const pct = Math.round((doneCount / totalMods) * 100);

  document.getElementById('globalProgressText').textContent = `${doneCount}/${totalMods}`;
  const bar = document.getElementById('globalProgressBar');
  if (bar) bar.style.width = `${pct}%`;

  document.getElementById('navCurriculumBadge').textContent = `${doneCount}/${totalMods}`;
  document.getElementById('navDebugBadge').textContent = `${dbgCount}/${DEBUG_CASES.length}`;

  document.getElementById('sidebarVendorSummary').innerHTML = `
    <div class="svs-title">
      <span>${v.shortName}</span>
      <span class="tag tag-blue" style="font-size:10px;padding:1px 6px;">Aktif</span>
    </div>
    <div class="svs-ide">${v.series} · ${v.ide}</div>
    <div class="svs-grid">
      <div class="svs-cell"><span>Input</span><strong>${v.addr.input(0)}</strong></div>
      <div class="svs-cell"><span>Output</span><strong>${v.addr.output(0)}</strong></div>
      <div class="svs-cell"><span>Mem</span><strong>${v.addr.mem(0)}</strong></div>
    </div>
  `;

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === appState.view);
  });
}

function navigate(view, opts = {}) {
  stopLadderSim();
  stopPlantSim();
  stopLadderEditor();
  if (opts.moduleId) {
    appState.activeModuleId = opts.moduleId;
  }
  if (opts.scenario) {
    setLadderSimScenario(opts.scenario);
  }
  appState.view = view;
  closeMobileMenu();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function closeMobileMenu() {
  sidebar.classList.remove('open');
  sidebarBackdrop.classList.remove('open');
}

function getNextUnfinishedModule() {
  return CURRICULUM_MODULES.find((m) => !appState.progress.doneModules.includes(m.id)) || CURRICULUM_MODULES[0];
}

/* ==========================================================================
   VIEW 1: Home & Learning Roadmap
   ========================================================================== */
function renderHome() {
  const v = getVendor(appState.progress.vendor);
  const doneCount = appState.progress.doneModules.length;
  const dbgCount = appState.progress.solvedDebug.length;
  const nextMod = getNextUnfinishedModule();
  const nextIdx = CURRICULUM_MODULES.findIndex((m) => m.id === nextMod.id) + 1;

  const stages = [
    {
      key: 'Fondasi',
      badge: 'Tahap 1 · Dari Nol',
      cls: 'tag-teal',
      title: 'Fondasi Fisik, Listrik & Data',
      mods: CURRICULUM_MODULES.filter((m) => m.stage === 'Fondasi'),
    },
    {
      key: 'Basic',
      badge: 'Tahap 2 · Dasar',
      cls: 'tag-green',
      title: 'Logika Ladder & Standar Motor',
      mods: CURRICULUM_MODULES.filter((m) => m.stage === 'Basic'),
    },
    {
      key: 'Menengah',
      badge: 'Tahap 3 · Menengah',
      cls: 'tag-blue',
      title: 'Kontrol Proses, PID & Jaringan',
      mods: CURRICULUM_MODULES.filter((m) => m.stage === 'Menengah'),
    },
  ];

  const vendorRows = Object.values(PLC_VENDORS).map((pv) => `
    <tr class="${pv.id === v.id ? 'active-vendor-row' : ''}" data-pick-vendor="${pv.id}" style="cursor:pointer;" title="Klik untuk mengganti seluruh aplikasi ke ${pv.name}">
      <td><strong>${pv.shortName}</strong> ${pv.id === v.id ? '<span class="tag tag-blue" style="font-size:10px;padding:1px 6px;margin-left:4px;">Aktif</span>' : ''}<br/><span style="font-size:11px;color:var(--ink-muted)">${pv.series}</span></td>
      <td class="mono">${pv.addr.input(0)}, ${pv.addr.input(1)}</td>
      <td class="mono">${pv.addr.output(0)}, ${pv.addr.output(1)}</td>
      <td class="mono">${pv.addr.mem(0)}</td>
      <td class="mono">${pv.addr.timer(0)}</td>
      <td class="mono">${pv.rawLabel}</td>
      <td style="font-size:12px;">${pv.ide}</td>
    </tr>
  `).join('');

  mainContent.innerHTML = `
    <section class="hero-banner">
      <div>
        <h1>Selamat Datang di PLC &amp; DCS Process Plant Lab</h1>
        <p>Workbench belajar mandiri untuk menguasai <strong>PLC &amp; dasar DCS</strong> dari hal paling mendasar (isi panel 24 VDC, wiring fisik ↔ ladder, PNP/NPN, NO/NC) hingga <strong>siap kerja di process plant tambang</strong> (<strong>Allen-Bradley, ABB, Yokogawa</strong> + 4 merek lain, interlock &amp; permissive, sequence, 4–20 mA &amp; PID, komunikasi industri, serta standar ISA-101, IEC 62682 &amp; IEC 61511).</p>
        <div class="hero-actions">
          <button class="btn btn-primary" id="btnHeroResume">
            ${doneCount === 0 ? `Mulai dari Modul 1 (${nextMod.title.split(',')[0]})` : `Lanjut Modul ${nextIdx}: ${nextMod.title.slice(0, 32)}…`}
          </button>
          <button class="btn btn-secondary" data-go="ladder-sim">Simulator (14 Skenario)</button>
          <button class="btn btn-secondary" data-go="wiring">Lab Wiring</button>
          <button class="btn btn-secondary" data-go="plant-sim">HMI Process Plant</button>
          <button class="btn btn-secondary" data-go="exam">Ujian &amp; Buku Saku</button>
        </div>
      </div>
      <div class="hero-stats">
        <div class="stat-box">
          <div class="stat-num">${doneCount}/${CURRICULUM_MODULES.length}</div>
          <div class="stat-label">Modul Selesai</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">${dbgCount}/${DEBUG_CASES.length}</div>
          <div class="stat-label">Kasus Debug</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">${Object.keys(PLC_VENDORS).length}</div>
          <div class="stat-label">Merek PLC / DCS</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">${GLOSSARY_TERMS.length}</div>
          <div class="stat-label">Istilah Lapangan</div>
        </div>
      </div>
    </section>

    <!-- 3-Stage Structured Learning Roadmap -->
    <div class="section-label">Peta Belajar Terstruktur (Klik judul modul untuk langsung membuka)</div>
    <div class="roadmap-strip">
      ${stages.map((st) => {
        const stDone = st.mods.filter((m) => appState.progress.doneModules.includes(m.id)).length;
        return `
          <div class="stage-panel">
            <div class="stage-panel-head">
              <span class="tag ${st.cls}">${st.badge}</span>
              <span class="mono" style="font-size:11.5px;color:var(--ink-muted);font-weight:700;">${stDone}/${st.mods.length}</span>
            </div>
            <h3>${st.title}</h3>
            <ol class="stage-list" start="${CURRICULUM_MODULES.indexOf(st.mods[0]) + 1}">
              ${st.mods.map((m) => {
                const isMdone = appState.progress.doneModules.includes(m.id);
                return `<li style="margin-bottom:5px;">
                  <a href="#" data-open-mod="${m.id}" style="color:${isMdone ? 'var(--live-green)' : 'var(--ink-primary)'};text-decoration:none;font-weight:${isMdone ? '600' : '500'};">
                    ${isMdone ? '✓ ' : ''}${m.title}
                  </a>
                </li>`;
              }).join('')}
            </ol>
          </div>
        `;
      }).join('')}
    </div>

    <!-- Interactive Workbench Labs -->
    <div class="section-label">Laboratorium Praktik &amp; Troubleshooting</div>
    <div class="grid-3" style="margin-bottom:20px;">
      <div class="track-card">
        <span class="tag tag-green" style="align-self:flex-start;">Lab Digital · Real-Time</span>
        <h3>Ladder Simulator &amp; Editor</h3>
        <p>Kontrol mode CPU (<code>RUN/STOP/+1 Scan</code>), tombol <em>Momentary</em> panel asli, <strong>Force I/O</strong>, grafik gelombang waktu, serta misi merakit Ladder dengan penilai otomatis.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-go="ladder-sim">Buka Simulator</button>
          <button class="btn btn-secondary btn-sm" data-go="ladder-editor">Editor Manual →</button>
        </div>
      </div>
      <div class="track-card">
        <span class="tag tag-blue" style="align-self:flex-start;">Lab Proses · SCADA CCR</span>
        <h3>Process Plant &amp; 4–20 mA PID</h3>
        <p>Operasikan Sump Tank <code>TK-201</code> di mode AUTO/MANUAL (<em>Bumpless</em>), tukar pompa Duty/Standby, cek tabel kalibrasi 5-titik 4–20 mA, dan tuning kurva PID.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-go="plant-sim">HMI Plant</button>
          <button class="btn btn-secondary btn-sm" data-go="analog-pid">4–20 mA &amp; PID →</button>
        </div>
      </div>
      <div class="track-card">
        <span class="tag tag-amber" style="align-self:flex-start;">Siap Lapangan</span>
        <h3>Komunikasi, Debug &amp; Glosarium</h3>
        <p>Pelajari frame Modbus TCP &amp; cek Subnet IP, pecahkan 7 kasus bug nyata lapangan, dan kuasai 37 kosakata harian engineer tambang.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-go="comms">Komunikasi</button>
          <button class="btn btn-secondary btn-sm" data-go="debug">7 Kasus Debug</button>
          <button class="btn btn-secondary btn-sm" data-go="glossary">Glosarium</button>
        </div>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">Peta Cepat Addressing 5 Merek PLC (Klik Baris untuk Mengganti Platform)</div>
          <div class="surface-subtitle">Platform aktif saat ini: <strong>${v.name}</strong> — seluruh diagram tangga &amp; contoh kode mengikuti baris yang disorot.</div>
        </div>
        <button class="btn btn-secondary btn-sm" data-go="reference">Tabel Referensi Lengkap</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Merek PLC</th>
              <th>Input (DI)</th>
              <th>Output (DO)</th>
              <th>Internal Bit</th>
              <th>Timer</th>
              <th>Analog 4–20 mA</th>
              <th>Software IDE</th>
            </tr>
          </thead>
          <tbody>${vendorRows}</tbody>
        </table>
      </div>
    </div>
  `;

  mainContent.querySelector('#btnHeroResume').addEventListener('click', () => {
    navigate('curriculum', { moduleId: nextMod.id });
  });

  mainContent.querySelectorAll('[data-open-mod]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      navigate('curriculum', { moduleId: link.dataset.openMod });
    });
  });

  mainContent.querySelectorAll('[data-pick-vendor]').forEach((row) => {
    row.addEventListener('click', () => {
      const vid = row.dataset.pickVendor;
      if (PLC_VENDORS[vid]) {
        appState.progress.vendor = vid;
        saveProgress();
        updateChrome();
        renderHome();
        showToast(`Platform PLC diubah ke ${PLC_VENDORS[vid].name}`);
      }
    });
  });

  mainContent.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.go));
  });
}

/* ==========================================================================
   VIEW 2: Curriculum (15 Modules: Fondasi -> Basic -> Menengah)
   ========================================================================== */
function renderCurriculum() {
  const v = getVendor(appState.progress.vendor);
  const mod = CURRICULUM_MODULES.find((m) => m.id === appState.activeModuleId) || CURRICULUM_MODULES[0];
  const modGlobalIdx = CURRICULUM_MODULES.findIndex((m) => m.id === mod.id);
  const isDone = appState.progress.doneModules.includes(mod.id);

  const resolvedBody = resolveAddrTokens(mod.bodyHtml, v.id);
  const resolvedSt = resolveAddrTokens(mod.stCode, v.id);
  const resolvedFbd = resolveAddrTokens(mod.fbdText, v.id);
  const resolvedRungs = resolveRungs(mod.rungs, v.id);
  const moduleVisualHtml = renderModuleVisual(mod.id, v.id);

  const vocabHtml = Array.isArray(mod.vocab) && mod.vocab.length
    ? `
      <div style="margin:16px 0;">
        <div class="section-label">Istilah Kerja Profesional ↔ Arti Bahasa Mudah</div>
        <div class="vocab-grid">
          ${mod.vocab.map((vc) => `
            <div class="vocab-item">
              <div class="vocab-term">${vc.term}</div>
              <div class="vocab-plain">= ${vc.plain}</div>
              <div class="vocab-desc">${vc.desc}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `
    : '';

  const moduleRefs = getReferencesByIds(mod.refs || []);
  const moduleRefsHtml = moduleRefs.length
    ? `
      <div style="margin-top:16px;padding:12px 14px;background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);">
        <div class="section-label" style="margin-bottom:6px;">Acuan Standar &amp; Manual Resmi Modul Ini</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${moduleRefs.map((ref) => `<a href="${ref.url}" target="_blank" rel="noopener noreferrer" class="tag tag-blue" style="text-decoration:none;">${ref.org}: ${ref.title.split('—')[0].trim()} ↗</a>`).join('')}
        </div>
      </div>
    `
    : '';

  let codeViewHtml = '';
  let rawCopyText = '';
  if (appState.activeLang === 'ld') {
    codeViewHtml = `<div class="ladder-frame">${renderLadderSVG(resolvedRungs)}</div>`;
  } else if (appState.activeLang === 'st') {
    rawCopyText = resolvedSt;
    codeViewHtml = `
      <div class="code-panel">
        <div class="code-panel-bar">
          <span class="mono">IEC 61131-3 Structured Text · ${v.shortName}</span>
          <button class="copy-code-btn" id="btnCopyLessonCode" type="button">Salin Kode</button>
        </div>
        <pre class="code-block">${resolvedSt.replace(/</g, '&lt;')}</pre>
      </div>
    `;
  } else {
    rawCopyText = resolvedFbd;
    codeViewHtml = `
      <div class="code-panel">
        <div class="code-panel-bar">
          <span class="mono">Diagram Alir Blok / Ringkasan FBD · ${v.shortName}</span>
          <button class="copy-code-btn" id="btnCopyLessonCode" type="button">Salin Teks</button>
        </div>
        <pre class="code-block" style="background:#101c30">${resolvedFbd.replace(/</g, '&lt;')}</pre>
      </div>
    `;
  }

  // Build grouped sidebar list with stage filter
  const stageMeta = [
    { key: 'Fondasi', label: 'Tahap 1 · Fondasi Nol' },
    { key: 'Basic', label: 'Tahap 2 · Dasar PLC' },
    { key: 'Menengah', label: 'Tahap 3 · Menengah Plant' },
  ];

  let sidebarListHtml = '';
  stageMeta.forEach((st) => {
    if (appState.moduleStageFilter !== 'ALL' && appState.moduleStageFilter !== st.key) return;
    const groupMods = CURRICULUM_MODULES.filter((m) => m.stage === st.key);
    sidebarListHtml += `<div class="module-stage-heading">${st.label}</div>`;
    groupMods.forEach((m) => {
      const idx = CURRICULUM_MODULES.indexOf(m);
      const done = appState.progress.doneModules.includes(m.id);
      sidebarListHtml += `
        <button class="module-btn ${m.id === mod.id ? 'active' : ''} ${done ? 'done' : ''}" data-mod-id="${m.id}">
          <span class="mod-num">${done ? '✓' : idx + 1}</span>
          <div class="mod-meta">
            <strong>${m.title}</strong>
            <span>${m.level} · ${m.duration}</span>
          </div>
        </button>
      `;
    });
  });

  const stageTagCls = mod.stage === 'Fondasi' ? 'tag-teal' : mod.stage === 'Basic' ? 'tag-green' : 'tag-blue';

  mainContent.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Modul Belajar Lengkap (Dari Nol → Menengah)</h1>
        <p>15 modul bertahap dengan bahasa mudah dipahami + istilah profesional pabrik. Seluruh alamat otomatis memakai standar <strong>${v.name}</strong> (${v.ide}).</p>
      </div>
      <span class="tag tag-slate mono">Modul ${modGlobalIdx + 1} dari ${CURRICULUM_MODULES.length}</span>
    </div>

    <div class="curriculum-layout">
      <div class="module-list">
        <div class="module-filter-bar">
          ${[
            ['ALL', `Semua (${CURRICULUM_MODULES.length})`],
            ['Fondasi', 'Fondasi'],
            ['Basic', 'Basic'],
            ['Menengah', 'Menengah'],
          ].map(([k, lbl]) => `
            <button class="btn btn-xs ${appState.moduleStageFilter === k ? 'btn-primary' : 'btn-secondary'}" data-stage-filter="${k}">${lbl}</button>
          `).join('')}
        </div>
        <div class="module-scroll">
          ${sidebarListHtml}
        </div>
      </div>

      <article class="surface">
        <div class="surface-header">
          <div style="flex:1;min-width:240px;">
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:6px;flex-wrap:wrap;">
              <span class="tag ${stageTagCls}">Modul ${modGlobalIdx + 1} · ${mod.level}</span>
              <span style="font-size:12px;color:var(--ink-muted)">Waktu baca ±${mod.duration}</span>
            </div>
            <h2 style="font-size:21px;line-height:1.28;">${mod.title}</h2>
            <p class="surface-subtitle" style="font-size:13.5px;margin-top:4px;">${mod.summary}</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-self:flex-start;">
            ${mod.trySim ? `<button class="btn btn-sm btn-secondary" id="btnTrySimNow">${mod.trySim.label} →</button>` : ''}
            <button class="btn btn-sm ${isDone ? 'btn-success' : 'btn-primary'}" id="btnToggleModDone">
              ${isDone ? '✓ Selesai Dipelajari' : 'Tandai Selesai'}
            </button>
          </div>
        </div>

        ${vocabHtml}

        <div class="lesson-body">${resolvedBody}</div>

        <div style="margin:16px 0 18px;">
          <div class="section-label">Ilustrasi Visual Konsep (${v.shortName})</div>
          ${moduleVisualHtml}
        </div>

        <div style="margin-top:18px;">
          <div class="surface-header" style="margin-bottom:10px;">
            <strong style="font-size:13.8px;">Contoh Program &amp; Diagram (${v.shortName})</strong>
            <div class="lang-tabs">
              <button class="lang-tab ${appState.activeLang === 'ld' ? 'active' : ''}" data-lang="ld">Ladder (LD)</button>
              <button class="lang-tab ${appState.activeLang === 'st' ? 'active' : ''}" data-lang="st">Structured Text (ST)</button>
              <button class="lang-tab ${appState.activeLang === 'fbd' ? 'active' : ''}" data-lang="fbd">Blok / Ringkasan</button>
            </div>
          </div>
          ${codeViewHtml}
        </div>

        ${moduleRefsHtml}

        <div class="quiz-box">
          <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--accent);margin-bottom:4px;">Uji Pemahaman Lapangan</div>
          <strong style="font-size:14px;">${resolveAddrTokens(mod.quiz.question, v.id)}</strong>
          <div class="quiz-options">
            ${mod.quiz.options.map((opt, idx) => `
              <button class="quiz-option" data-quiz-idx="${idx}">${resolveAddrTokens(opt, v.id)}</button>
            `).join('')}
          </div>
          <div id="quizFeedbackHost"></div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:18px;padding-top:14px;border-top:1px solid var(--border-subtle);gap:10px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" id="btnPrevMod">← Modul Sebelumnya</button>
          <span style="font-size:12px;color:var(--ink-muted);">Pintasan keyboard: <kbd>[</kbd> dan <kbd>]</kbd></span>
          <button class="btn btn-primary btn-sm" id="btnNextMod">Modul Berikutnya →</button>
        </div>
      </article>
    </div>
  `;

  mainContent.querySelectorAll('[data-stage-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.moduleStageFilter = btn.dataset.stageFilter;
      renderCurriculum();
    });
  });

  mainContent.querySelectorAll('[data-mod-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeModuleId = btn.dataset.modId;
      renderCurriculum();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  });

  mainContent.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeLang = btn.dataset.lang;
      renderCurriculum();
    });
  });

  const copyBtn = mainContent.querySelector('#btnCopyLessonCode');
  if (copyBtn && rawCopyText) {
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(rawCopyText);
        showToast('Kode berhasil disalin ke clipboard!');
      } catch {
        showToast('Gagal menyalin kode.');
      }
    });
  }

  const trySimBtn = mainContent.querySelector('#btnTrySimNow');
  if (trySimBtn && mod.trySim) {
    trySimBtn.addEventListener('click', () => {
      navigate(mod.trySim.view, { scenario: mod.trySim.scenario });
    });
  }

  mainContent.querySelector('#btnToggleModDone').addEventListener('click', () => {
    const idx = appState.progress.doneModules.indexOf(mod.id);
    if (idx === -1) {
      appState.progress.doneModules.push(mod.id);
      showToast(`Modul "${mod.title}" ditandai selesai!`);
    } else {
      appState.progress.doneModules.splice(idx, 1);
    }
    saveProgress();
    updateChrome();
    renderCurriculum();
  });

  mainContent.querySelectorAll('[data-quiz-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const picked = Number(btn.dataset.quizIdx);
      const ok = picked === mod.quiz.answer;
      mainContent.querySelectorAll('[data-quiz-idx]').forEach((b, i) => {
        b.classList.remove('correct', 'wrong');
        if (i === mod.quiz.answer) b.classList.add('correct');
        else if (i === picked && !ok) b.classList.add('wrong');
      });
      const fb = mainContent.querySelector('#quizFeedbackHost');
      fb.innerHTML = `<div class="quiz-feedback ${ok ? 'ok' : 'err'}"><strong>${ok ? 'Jawaban Tepat!' : 'Kurang tepat.'}</strong> ${resolveAddrTokens(mod.quiz.explanation, v.id)}</div>`;
      if (ok && !appState.progress.doneModules.includes(mod.id)) {
        appState.progress.doneModules.push(mod.id);
        saveProgress();
        updateChrome();
        showToast(`Kuis benar! Modul ${modGlobalIdx + 1} otomatis selesai.`);
      }
    });
  });

  const prevBtn = mainContent.querySelector('#btnPrevMod');
  const nextBtn = mainContent.querySelector('#btnNextMod');
  prevBtn.disabled = modGlobalIdx <= 0;
  nextBtn.disabled = modGlobalIdx >= CURRICULUM_MODULES.length - 1;
  prevBtn.addEventListener('click', () => {
    if (modGlobalIdx > 0) {
      appState.activeModuleId = CURRICULUM_MODULES[modGlobalIdx - 1].id;
      renderCurriculum();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
  nextBtn.addEventListener('click', () => {
    if (modGlobalIdx < CURRICULUM_MODULES.length - 1) {
      appState.activeModuleId = CURRICULUM_MODULES[modGlobalIdx + 1].id;
      renderCurriculum();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });
}

/* ==========================================================================
   VIEW 6: Debugging Challenges (7 Cases)
   ========================================================================== */
function renderDebug() {
  const v = getVendor(appState.progress.vendor);
  const dc = DEBUG_CASES.find((c) => c.id === appState.activeDebugId) || DEBUG_CASES[0];
  const resolvedRungs = resolveRungs(dc.rungs, v.id);

  mainContent.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Tantangan Debugging ("Cari Bug-nya!")</h1>
        <p>7 skenario keluhan nyata operator &amp; teknisi lapangan. Analisis potongan logika PLC berikut dengan notasi <strong>${v.name}</strong>.</p>
      </div>
      <span class="tag tag-amber">${appState.progress.solvedDebug.length}/${DEBUG_CASES.length} Terpecahkan</span>
    </div>

    <div class="debug-case-list">
      ${DEBUG_CASES.map((c, i) => {
        const solved = appState.progress.solvedDebug.includes(c.id);
        return `<button class="case-btn ${c.id === dc.id ? 'active' : ''} ${solved ? 'solved' : ''}" data-case-id="${c.id}">
          ${solved ? '✓' : `#${i + 1}`} ${c.difficulty} · ${c.area.split(' ')[0]}
        </button>`;
      }).join('')}
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">${dc.title}</div>
          <div class="surface-subtitle">Area Peralatan: <strong>${dc.area}</strong> · Tingkat: <strong>${dc.difficulty}</strong></div>
        </div>
        <span id="dbgStatusBadge" class="tag ${appState.progress.solvedDebug.includes(dc.id) ? 'tag-green' : 'tag-amber'}">${appState.progress.solvedDebug.includes(dc.id) ? '✓ Terpecahkan' : 'Belum Terpecahkan'}</span>
      </div>

      <div class="callout callout-warn">
        <strong>Laporan Keluhan Lapangan:</strong> ${dc.symptom}
      </div>

      <div class="ladder-frame" style="margin:14px 0;">
        ${renderLadderSVG(resolvedRungs)}
      </div>

      <div class="quiz-box" style="margin-top:12px;">
        <strong style="font-size:14px;">Apa akar masalah (root cause) yang paling akurat?</strong>
        <div class="quiz-options">
          ${dc.options.map((opt, idx) => `
            <button class="quiz-option" data-dbg-idx="${idx}">${resolveAddrTokens(opt, v.id)}</button>
          `).join('')}
        </div>
        <div id="dbgFeedbackHost"></div>
      </div>
    </div>
  `;

  mainContent.querySelectorAll('[data-case-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeDebugId = btn.dataset.caseId;
      renderDebug();
    });
  });

  mainContent.querySelectorAll('[data-dbg-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const picked = Number(btn.dataset.dbgIdx);
      const ok = picked === dc.answer;
      mainContent.querySelectorAll('[data-dbg-idx]').forEach((b, i) => {
        b.classList.remove('correct', 'wrong');
        if (i === dc.answer) b.classList.add('correct');
        else if (i === picked && !ok) b.classList.add('wrong');
      });
      mainContent.querySelector('#dbgFeedbackHost').innerHTML = `
        <div class="quiz-feedback ${ok ? 'ok' : 'err'}">
          <strong>${ok ? 'Analisis Tepat!' : 'Belum tepat.'}</strong> ${resolveAddrTokens(dc.explanation, v.id)}
        </div>
      `;
      if (ok && !appState.progress.solvedDebug.includes(dc.id)) {
        appState.progress.solvedDebug.push(dc.id);
        saveProgress();
        updateChrome();
        const badge = mainContent.querySelector('#dbgStatusBadge');
        if (badge) {
          badge.className = 'tag tag-green';
          badge.textContent = '✓ Terpecahkan';
        }
        const activeCaseBtn = mainContent.querySelector(`[data-case-id="${dc.id}"]`);
        if (activeCaseBtn) activeCaseBtn.classList.add('solved');
        showToast(`Kasus "${dc.title}" berhasil dipecahkan!`);
      }
    });
  });
}

/* ==========================================================================
   VIEW 7: Multi-PLC Reference Cheat Sheet
   ========================================================================== */
function renderReference() {
  const activeV = getVendor(appState.progress.vendor);
  const vendors = Object.values(PLC_VENDORS);

  const specRows = [
    ['Digital Input (DI)', 'di'],
    ['Digital Output (DO)', 'do'],
    ['Internal Relay / Bit', 'mem'],
    ['Timer (Contoh 5 dtk)', 'timer'],
    ['Counter (Contoh 10x)', 'counter'],
    ['Data Register / Word', 'word'],
    ['Analog Input (AI)', 'ai'],
    ['Protokol Umum', 'protocol'],
  ];

  mainContent.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Tabel Referensi Cepat Multi-PLC</h1>
        <p>Perbandingan berdampingan notasi alamat, timer, rentang analog 4–20 mA, dan software pemrograman untuk 5 merek PLC industri utama.</p>
      </div>
    </div>

    <div class="surface">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Elemen Memori</th>
              ${vendors.map((pv) => `<th style="${pv.id === activeV.id ? 'color:var(--accent);background:var(--accent-soft)' : ''}">${pv.shortName}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${specRows.map(([label, key]) => `
              <tr>
                <td><strong>${label}</strong></td>
                ${vendors.map((pv) => `<td class="mono" style="font-size:12px;${pv.id === activeV.id ? 'background:var(--accent-soft);font-weight:600;' : ''}">${pv.quickRef[key]}</td>`).join('')}
              </tr>
            `).join('')}
            <tr>
              <td><strong>Raw Analog 4–20 mA</strong></td>
              ${vendors.map((pv) => `<td class="mono" style="font-size:12px;${pv.id === activeV.id ? 'background:var(--accent-soft);font-weight:600;' : ''}">${pv.rawLabel}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>Software IDE</strong></td>
              ${vendors.map((pv) => `<td style="font-size:12px;${pv.id === activeV.id ? 'background:var(--accent-soft);font-weight:600;' : ''}">${pv.ide}</td>`).join('')}
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="grid-auto" style="margin-top:16px;">
      ${vendors.map((pv) => `
        <div class="surface" style="margin:0;${pv.id === activeV.id ? 'border-color:var(--accent)' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:14.5px;">${pv.name}</strong>
            ${pv.id === activeV.id ? '<span class="tag tag-blue">Aktif</span>' : `<button class="btn btn-secondary btn-sm" data-switch-vendor="${pv.id}">Gunakan</button>`}
          </div>
          <div style="font-size:12px;color:var(--ink-muted);margin-bottom:8px;">${pv.series} · ${pv.ide}</div>
          <p style="font-size:13px;">${pv.note}</p>
        </div>
      `).join('')}
    </div>
  `;

  mainContent.querySelectorAll('[data-switch-vendor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.progress.vendor = btn.dataset.switchVendor;
      saveProgress();
      updateChrome();
      renderReference();
      showToast(`Platform PLC diubah ke ${getVendor(appState.progress.vendor).name}`);
    });
  });
}

/* ==========================================================================
   VIEW 8: Glosarium Istilah Lapangan & Sumber Referensi Resmi
   ========================================================================== */
function renderGlossary() {
  const categories = ['ALL', 'Panel & Listrik', 'Logika PLC', 'Kontrol Proses', 'Operasi Lapangan'];

  mainContent.innerHTML = `
    <div class="page-header">
      <div>
        <h1>Glosarium Lapangan &amp; Sumber Referensi Resmi</h1>
        <p>Kamus praktis yang menjembatani <strong>istilah profesional engineer di pabrik</strong> dengan <strong>bahasa sehari-hari yang mudah dimengerti</strong>, lengkap dengan tautan manual resmi.</p>
      </div>
      <span class="tag tag-blue">${GLOSSARY_TERMS.length} Istilah</span>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div class="pill-tabs" id="glossaryCatTabs">
          ${categories.map((cat) => `<button class="pill-tab ${appState.glossaryCategory === cat ? 'active' : ''}" data-gcat="${cat}">${cat === 'ALL' ? 'Semua Kategori' : cat}</button>`).join('')}
        </div>
        <input type="text" id="glossarySearch" class="num-input" style="max-width:300px;font-family:var(--font-sans);" placeholder="Cari istilah (mis. PNP, LOTO, latch)..." />
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Istilah Profesional</th>
              <th>Arti Bahasa Mudah</th>
              <th>Penjelasan Konteks Pabrik</th>
            </tr>
          </thead>
          <tbody id="glossaryBody"></tbody>
        </table>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">Sumber Referensi &amp; Dokumentasi Standar Industri</div>
          <div class="surface-subtitle">Daftar literatur resmi internasional dan manual pabrikan yang menjadi rujukan materi di platform ini.</div>
        </div>
      </div>
      <div class="grid-auto">
        ${OFFICIAL_REFERENCES.map((ref) => `
          <div style="background:var(--bg-elevated);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);padding:14px;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong style="font-size:13.5px;line-height:1.3;">${ref.title}</strong>
              <span class="tag tag-slate" style="font-size:10px;">${ref.category}</span>
            </div>
            <div style="font-size:11.5px;color:var(--accent);font-weight:600;">${ref.org}</div>
            <p style="font-size:12.5px;flex:1;">${ref.desc}</p>
            <a href="${ref.url}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="align-self:flex-start;text-decoration:none;margin-top:4px;">Buka Sumber Resmi ↗</a>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  function drawRows(q = '') {
    const query = q.trim().toLowerCase();
    const filtered = GLOSSARY_TERMS.filter((g) => {
      const catOk = appState.glossaryCategory === 'ALL' || g.category === appState.glossaryCategory;
      const qOk = !query || g.term.toLowerCase().includes(query) || g.plain.toLowerCase().includes(query) || g.desc.toLowerCase().includes(query);
      return catOk && qOk;
    });

    mainContent.querySelector('#glossaryBody').innerHTML = filtered.length
      ? filtered.map((g) => `
          <tr>
            <td><strong>${g.term}</strong><br/><span style="font-size:10.5px;color:var(--ink-muted)">${g.category}</span></td>
            <td><span class="tag tag-blue">${g.plain}</span></td>
            <td style="font-size:13px;">${g.desc}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="3" style="text-align:center;color:var(--ink-muted);padding:18px;">Tidak ada istilah yang cocok dengan pencarian "${q}".</td></tr>`;
  }

  drawRows('');
  mainContent.querySelector('#glossarySearch').addEventListener('input', (e) => drawRows(e.target.value));
  mainContent.querySelectorAll('[data-gcat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.glossaryCategory = btn.dataset.gcat;
      renderGlossary();
    });
  });
}

/* ==========================================================================
   Router, Keyboard Shortcuts & Event Wiring
   ========================================================================== */
function renderCurrentView() {
  updateChrome();
  switch (appState.view) {
    case 'home':
      renderHome();
      break;
    case 'curriculum':
      renderCurriculum();
      break;
    case 'ladder-sim':
      mountLadderSim(mainContent, appState.progress.vendor);
      break;
    case 'ladder-editor':
      mountLadderEditor(mainContent, appState.progress.vendor);
      break;
    case 'plant-sim':
      mountPlantSim(mainContent, appState.progress.vendor);
      break;
    case 'analog-pid':
      mountAnalogPid(mainContent, appState.progress.vendor);
      break;
    case 'wiring':
      mountWiringLab(mainContent, appState.progress.vendor);
      break;
    case 'comms':
      mountCommsLab(mainContent, appState.progress.vendor);
      break;
    case 'debug':
      renderDebug();
      break;
    case 'platforms':
      mountPlatformCatalog(mainContent, appState.progress.vendor, (vId) => {
        appState.progress.vendor = vId;
        saveProgress();
        renderCurrentView();
        showToast(`Merek PLC aktif: ${getVendor(vId).name}`);
      });
      break;
    case 'reference':
      renderReference();
      break;
    case 'glossary':
      renderGlossary();
      break;
    case 'exam':
      mountExamCheatSheet(mainContent, appState.progress.vendor, (modId) => navigate('curriculum', { moduleId: modId }));
      break;
    default:
      renderHome();
  }
}

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => navigate(btn.dataset.view));
});

document.getElementById('brandHomeTrigger').addEventListener('click', () => navigate('home'));
document.getElementById('progressChip').addEventListener('click', () => {
  const nextMod = getNextUnfinishedModule();
  navigate('curriculum', { moduleId: nextMod.id });
});

vendorSelect.addEventListener('change', (e) => {
  appState.progress.vendor = e.target.value;
  saveProgress();
  stopLadderSim();
  stopPlantSim();
  stopLadderEditor();
  renderCurrentView();
  showToast(`Merek PLC aktif: ${getVendor(appState.progress.vendor).name}`);
});

document.getElementById('mobileMenuBtn').addEventListener('click', () => {
  sidebar.classList.toggle('open');
  sidebarBackdrop.classList.toggle('open');
});
sidebarBackdrop.addEventListener('click', closeMobileMenu);

document.getElementById('resetProgressBtn').addEventListener('click', () => {
  if (confirm('Reset seluruh progres belajar dan kasus debugging yang tersimpan?')) {
    appState.progress.doneModules = [];
    appState.progress.solvedDebug = [];
    saveProgress();
    renderCurrentView();
    showToast('Progres belajar berhasil di-reset.');
  }
});

// Shortcut Help Modal
const shortcutHelpBtn = document.getElementById('shortcutHelpBtn');
const closeShortcutModalBtn = document.getElementById('closeShortcutModal');
if (shortcutHelpBtn && shortcutModal) {
  shortcutHelpBtn.addEventListener('click', () => {
    shortcutModal.hidden = !shortcutModal.hidden;
  });
  closeShortcutModalBtn?.addEventListener('click', () => {
    shortcutModal.hidden = true;
  });
  shortcutModal.addEventListener('click', (e) => {
    if (e.target === shortcutModal) shortcutModal.hidden = true;
  });
}

// Global Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  const tag = document.activeElement?.tagName;
  const inInput = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

  if (e.key === 'Escape') {
    if (shortcutModal && !shortcutModal.hidden) shortcutModal.hidden = true;
    closeMobileMenu();
    return;
  }

  // Alt + 1..7 switches PLC vendor anywhere
  if (e.altKey && ['1', '2', '3', '4', '5', '6', '7'].includes(e.key)) {
    const keys = Object.keys(PLC_VENDORS);
    const chosen = keys[Number(e.key) - 1];
    if (chosen) {
      e.preventDefault();
      appState.progress.vendor = chosen;
      saveProgress();
      stopLadderSim();
      stopPlantSim();
      stopLadderEditor();
      renderCurrentView();
      showToast(`Merek PLC aktif: ${getVendor(chosen).name}`);
    }
    return;
  }

  if (inInput) return;

  if (e.key === '?') {
    if (shortcutModal) shortcutModal.hidden = !shortcutModal.hidden;
  } else if (appState.view === 'curriculum' && (e.key === '[' || e.key === ']')) {
    const idx = CURRICULUM_MODULES.findIndex((m) => m.id === appState.activeModuleId);
    if (e.key === '[' && idx > 0) {
      appState.activeModuleId = CURRICULUM_MODULES[idx - 1].id;
      renderCurriculum();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (e.key === ']' && idx < CURRICULUM_MODULES.length - 1) {
      appState.activeModuleId = CURRICULUM_MODULES[idx + 1].id;
      renderCurriculum();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
});

// Boot
renderCurrentView();
