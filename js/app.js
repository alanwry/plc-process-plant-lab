/**
 * PLC Process Plant Lab — Main Application Controller
 */

import { PLC_VENDORS, getVendor, resolveAddrTokens } from './plc-vendors.js';
import { CURRICULUM_MODULES } from './curriculum-data.js';
import { DEBUG_CASES } from './debug-cases.js';
import { renderLadderSVG } from './ladder-renderer.js';
import { mountLadderSim, stopLadderSim } from './ladder-sim.js';
import { mountPlantSim, stopPlantSim } from './plant-sim.js';
import { mountAnalogPid } from './analog-pid.js';
import { mountCommsLab } from './comms-lab.js';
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
    return {
      vendor: PLC_VENDORS[parsed.vendor] ? parsed.vendor : 'mitsubishi',
      doneModules: Array.isArray(parsed.doneModules) ? parsed.doneModules : [],
      solvedDebug: Array.isArray(parsed.solvedDebug) ? parsed.solvedDebug : [],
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
  activeLang: 'ld', // 'ld' | 'st' | 'fbd'
  activeDebugId: DEBUG_CASES[0].id,
  progress: loadProgress(),
};

const mainContent = document.getElementById('mainContent');
const vendorSelect = document.getElementById('vendorSelect');
const sidebar = document.getElementById('sidebar');
const sidebarBackdrop = document.getElementById('sidebarBackdrop');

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
  vendorSelect.value = v.id;

  const doneCount = appState.progress.doneModules.length;
  const dbgCount = appState.progress.solvedDebug.length;
  document.getElementById('globalProgressText').textContent = `${doneCount}/${CURRICULUM_MODULES.length}`;
  document.getElementById('navCurriculumBadge').textContent = `${doneCount}/${CURRICULUM_MODULES.length}`;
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

function navigate(view) {
  stopLadderSim();
  stopPlantSim();
  stopLadderEditor();
  appState.view = view;
  closeMobileMenu();
  renderCurrentView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function closeMobileMenu() {
  sidebar.classList.remove('open');
  sidebarBackdrop.classList.remove('open');
}

/* ==========================================================================
   VIEW 1: Home & Roadmap
   ========================================================================== */
function renderHome() {
  const v = getVendor(appState.progress.vendor);
  const doneCount = appState.progress.doneModules.length;
  const dbgCount = appState.progress.solvedDebug.length;

  const vendorRows = Object.values(PLC_VENDORS).map((pv) => `
    <tr class="${pv.id === v.id ? 'active-vendor-row' : ''}">
      <td><strong>${pv.shortName}</strong><br/><span style="font-size:11px;color:var(--ink-muted)">${pv.series}</span></td>
      <td class="mono">${pv.addr.input(0)}, ${pv.addr.input(1)}</td>
      <td class="mono">${pv.addr.output(0)}, ${pv.addr.output(1)}</td>
      <td class="mono">${pv.addr.mem(0)}</td>
      <td class="mono">${pv.addr.timer(0)}</td>
      <td style="font-size:12px;">${pv.ide}</td>
    </tr>
  `).join('');

  mainContent.innerHTML = `
    <section class="hero-banner">
      <div>
        <h1>Selamat Datang di PLC Process Plant Lab</h1>
        <p>Platform latihan praktis untuk menguasai dasar pemrograman PLC hingga level menengah dengan konteks <strong>process plant pertambangan</strong> (konveyor, sump tank, pompa slurry, interlock, 4–20 mA, dan PID). Ganti merek PLC kapan saja di pojok kanan atas—seluruh notasi alamat akan menyesuaikan otomatis.</p>
        <div class="hero-actions">
          <button class="btn btn-primary" data-go="curriculum">Mulai Belajar Kurikulum</button>
          <button class="btn btn-secondary" data-go="ladder-sim">Buka Ladder Simulator</button>
          <button class="btn btn-secondary" data-go="plant-sim">Simulasi Process Plant</button>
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
          <div class="stat-num">5</div>
          <div class="stat-label">Brand PLC</div>
        </div>
        <div class="stat-box">
          <div class="stat-num">4</div>
          <div class="stat-label">Simulasi Live</div>
        </div>
      </div>
    </section>

    <div class="grid-3" style="margin-bottom:20px;">
      <div class="track-card">
        <span class="tag tag-blue" style="align-self:flex-start;">Track 1 · Basic → Menengah</span>
        <h3>Materi LD / ST / FBD</h3>
        <p>8 modul terstruktur mulai dari sinyal DI/DO, <em>seal-in</em> motor, Timer/Counter, <em>interlock</em>, ST &amp; FBD, <em>sequence</em> konveyor, analog &amp; PID, hingga komunikasi industri.</p>
        <button class="btn btn-secondary btn-sm" data-go="curriculum">Buka Materi →</button>
      </div>
      <div class="track-card">
        <span class="tag tag-green" style="align-self:flex-start;">Track 2 · Interaktif</span>
        <h3>Simulator &amp; Editor Ladder</h3>
        <p>Jalankan simulasi PLC real-time, gambar sendiri rung Ladder Diagram (<em>live test</em> + auto ST), uji pompa <em>duty/standby</em>, 4–20 mA, dan PID.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-go="ladder-editor">Editor Manual</button>
          <button class="btn btn-secondary btn-sm" data-go="plant-sim">Process Plant →</button>
        </div>
      </div>
      <div class="track-card">
        <span class="tag tag-amber" style="align-self:flex-start;">Track 3 · Lapangan</span>
        <h3>Komunikasi &amp; Debugging</h3>
        <p>Pahami TCP/IP, Modbus TCP/RTU, PROFINET, EtherNet/IP, dan OPC UA, serta latih 5 studi kasus <em>troubleshooting</em> nyata lapangan.</p>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-secondary btn-sm" data-go="comms">Lab Komunikasi</button>
          <button class="btn btn-secondary btn-sm" data-go="debug">Debugging →</button>
        </div>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">Perbandingan Cepat Addressing Multi-PLC</div>
          <div class="surface-subtitle">Baris yang disorot menunjukkan platform aktif saat ini (<strong>${v.name}</strong>).</div>
        </div>
        <button class="btn btn-secondary btn-sm" data-go="reference">Lihat Tabel Lengkap</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Merek PLC</th>
              <th>Input (DI)</th>
              <th>Output (DO)</th>
              <th>Internal</th>
              <th>Timer</th>
              <th>Software IDE</th>
            </tr>
          </thead>
          <tbody>${vendorRows}</tbody>
        </table>
      </div>
    </div>
  `;

  mainContent.querySelectorAll('[data-go]').forEach((btn) => {
    btn.addEventListener('click', () => navigate(btn.dataset.go));
  });
}

/* ==========================================================================
   VIEW 2: Curriculum (LD / ST / FBD)
   ========================================================================== */
function renderCurriculum() {
  const v = getVendor(appState.progress.vendor);
  const mod = CURRICULUM_MODULES.find((m) => m.id === appState.activeModuleId) || CURRICULUM_MODULES[0];
  const isDone = appState.progress.doneModules.includes(mod.id);
  const resolvedBody = resolveAddrTokens(mod.bodyHtml, v.id);
  const resolvedSt = resolveAddrTokens(mod.stCode, v.id);
  const resolvedFbd = resolveAddrTokens(mod.fbdText, v.id);
  const resolvedRungs = resolveRungs(mod.rungs, v.id);
  const moduleVisualHtml = renderModuleVisual(mod.id, v.id);
  const moduleRefs = getReferencesByIds(mod.refs || []);
  const moduleRefsHtml = moduleRefs.length
    ? `
      <div style="margin-top:16px;padding:12px 14px;background:var(--bg-subtle);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);">
        <div style="font-size:11.5px;font-weight:700;text-transform:uppercase;color:var(--ink-muted);margin-bottom:6px;">Sumber Referensi Modul</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${moduleRefs.map((ref) => `<a href="${ref.url}" target="_blank" rel="noopener noreferrer" class="tag tag-blue" style="text-decoration:none;">${ref.org}: ${ref.title.split('—')[0].trim()} ↗</a>`).join('')}
        </div>
      </div>
    `
    : '';

  let codeViewHtml = '';
  if (appState.activeLang === 'ld') {
    codeViewHtml = `<div class="ladder-frame">${renderLadderSVG(resolvedRungs)}</div>`;
  } else if (appState.activeLang === 'st') {
    codeViewHtml = `<pre class="code-block">${resolvedSt.replace(/</g, '&lt;')}</pre>`;
  } else {
    codeViewHtml = `<pre class="code-block" style="background:#162032">${resolvedFbd.replace(/</g, '&lt;')}</pre>`;
  }

  mainContent.innerHTML = `
    <div class="page-header">
      <h1>Materi Pemrograman PLC (Basic → Menengah)</h1>
      <p>Semua contoh kode, gambar konsep, dan alamat mengikuti format <strong>${v.name}</strong> (${v.ide}).</p>
    </div>

    <div class="curriculum-layout">
      <div class="module-list">
        ${CURRICULUM_MODULES.map((m, idx) => {
          const done = appState.progress.doneModules.includes(m.id);
          return `
            <button class="module-btn ${m.id === mod.id ? 'active' : ''} ${done ? 'done' : ''}" data-mod-id="${m.id}">
              <span class="mod-num">${done ? '✓' : idx + 1}</span>
              <div class="mod-meta">
                <strong>${m.title}</strong>
                <span>${m.level} · ${m.duration}</span>
              </div>
            </button>
          `;
        }).join('')}
      </div>

      <article class="surface">
        <div class="surface-header">
          <div>
            <div style="display:flex;gap:8px;align-items:center;margin-bottom:4px;">
              <span class="tag ${mod.level === 'Basic' ? 'tag-green' : 'tag-blue'}">${mod.level}</span>
              <span style="font-size:12px;color:var(--ink-muted)">Estimasi ${mod.duration}</span>
            </div>
            <h2 style="font-size:20px;">${mod.title}</h2>
            <p class="surface-subtitle">${mod.summary}</p>
          </div>
          <button class="btn btn-sm ${isDone ? 'btn-success' : 'btn-primary'}" id="btnToggleModDone">
            ${isDone ? '✓ Modul Selesai' : 'Tandai Selesai'}
          </button>
        </div>

        <div class="lesson-body">${resolvedBody}</div>

        <div style="margin:14px 0 18px;">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--ink-muted);margin-bottom:6px;">Ilustrasi Visual Konsep</div>
          ${moduleVisualHtml}
        </div>

        <div style="margin-top:18px;">
          <div class="surface-header" style="margin-bottom:10px;">
            <strong style="font-size:13.5px;">Contoh Implementasi (${v.shortName})</strong>
            <div class="lang-tabs">
              <button class="lang-tab ${appState.activeLang === 'ld' ? 'active' : ''}" data-lang="ld">Ladder (LD)</button>
              <button class="lang-tab ${appState.activeLang === 'st' ? 'active' : ''}" data-lang="st">Structured Text (ST)</button>
              <button class="lang-tab ${appState.activeLang === 'fbd' ? 'active' : ''}" data-lang="fbd">FBD</button>
            </div>
          </div>
          ${codeViewHtml}
        </div>

        ${moduleRefsHtml}

        <div class="quiz-box">
          <div style="font-size:12px;font-weight:700;text-transform:uppercase;color:var(--accent);margin-bottom:4px;">Cek Pemahaman</div>
          <strong style="font-size:14px;">${resolveAddrTokens(mod.quiz.question, v.id)}</strong>
          <div class="quiz-options">
            ${mod.quiz.options.map((opt, idx) => `
              <button class="quiz-option" data-quiz-idx="${idx}">${resolveAddrTokens(opt, v.id)}</button>
            `).join('')}
          </div>
          <div id="quizFeedbackHost"></div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:18px;padding-top:14px;border-top:1px solid var(--border-subtle);">
          <button class="btn btn-secondary btn-sm" id="btnPrevMod">← Sebelumnya</button>
          <button class="btn btn-primary btn-sm" id="btnNextMod">Modul Berikutnya →</button>
        </div>
      </article>
    </div>
  `;

  mainContent.querySelectorAll('[data-mod-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeModuleId = btn.dataset.modId;
      renderCurriculum();
    });
  });

  mainContent.querySelectorAll('[data-lang]').forEach((btn) => {
    btn.addEventListener('click', () => {
      appState.activeLang = btn.dataset.lang;
      renderCurriculum();
    });
  });

  mainContent.querySelector('#btnToggleModDone').addEventListener('click', () => {
    const idx = appState.progress.doneModules.indexOf(mod.id);
    if (idx === -1) appState.progress.doneModules.push(mod.id);
    else appState.progress.doneModules.splice(idx, 1);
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
      fb.innerHTML = `<div class="quiz-feedback ${ok ? 'ok' : 'err'}"><strong>${ok ? 'Benar!' : 'Kurang tepat.'}</strong> ${resolveAddrTokens(mod.quiz.explanation, v.id)}</div>`;
      if (ok && !appState.progress.doneModules.includes(mod.id)) {
        appState.progress.doneModules.push(mod.id);
        saveProgress();
        updateChrome();
      }
    });
  });

  const curIdx = CURRICULUM_MODULES.findIndex((m) => m.id === mod.id);
  const prevBtn = mainContent.querySelector('#btnPrevMod');
  const nextBtn = mainContent.querySelector('#btnNextMod');
  prevBtn.disabled = curIdx <= 0;
  nextBtn.disabled = curIdx >= CURRICULUM_MODULES.length - 1;
  prevBtn.addEventListener('click', () => {
    if (curIdx > 0) {
      appState.activeModuleId = CURRICULUM_MODULES[curIdx - 1].id;
      renderCurriculum();
    }
  });
  nextBtn.addEventListener('click', () => {
    if (curIdx < CURRICULUM_MODULES.length - 1) {
      appState.activeModuleId = CURRICULUM_MODULES[curIdx + 1].id;
      renderCurriculum();
    }
  });
}

/* ==========================================================================
   VIEW 6: Debugging Challenges
   ========================================================================== */
function renderDebug() {
  const v = getVendor(appState.progress.vendor);
  const dc = DEBUG_CASES.find((c) => c.id === appState.activeDebugId) || DEBUG_CASES[0];
  const resolvedRungs = resolveRungs(dc.rungs, v.id);

  mainContent.innerHTML = `
    <div class="page-header">
      <h1>Tantangan Debugging ("Cari Bug-nya!")</h1>
      <p>Latih ketelitian membaca logika PLC bermasalah sebelum pegang program asli di lapangan. Alamat menyesuaikan <strong>${v.name}</strong>.</p>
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
          <div class="surface-subtitle">Area: ${dc.area} · Level: <strong>${dc.difficulty}</strong></div>
        </div>
        <span id="dbgStatusBadge" class="tag ${appState.progress.solvedDebug.includes(dc.id) ? 'tag-green' : 'tag-amber'}">${appState.progress.solvedDebug.includes(dc.id) ? '✓ Terpecahkan' : 'Belum Terpecahkan'}</span>
      </div>

      <div class="callout callout-warn">
        <strong>Laporan Operator:</strong> ${dc.symptom}
      </div>

      <div class="ladder-frame" style="margin:14px 0;">
        ${renderLadderSVG(resolvedRungs)}
      </div>

      <div class="quiz-box" style="margin-top:12px;">
        <strong style="font-size:14px;">Apa akar masalah (root cause) yang paling tepat?</strong>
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
      <h1>Referensi Cepat Multi-PLC</h1>
      <p>Perbandingan penamaan alamat, rentang analog, software IDE, dan catatan penting untuk 5 merek PLC industri paling umum.</p>
    </div>

    <div class="surface">
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Elemen</th>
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
            ${pv.id === activeV.id ? '<span class="tag tag-blue">Aktif</span>' : `<button class="btn btn-secondary btn-sm" data-switch-vendor="${pv.id}">Pakai</button>`}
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
    });
  });
}

/* ==========================================================================
   VIEW 8: Glosarium Istilah & Sumber Referensi Resmi
   ========================================================================== */
function renderGlossary() {
  mainContent.innerHTML = `
    <div class="page-header">
      <h1>Glosarium Istilah &amp; Sumber Referensi</h1>
      <p>Padanan bahasa umum untuk istilah teknis PLC/process plant yang sering ditemui di lapangan, serta daftar dokumentasi resmi yang menjadi acuan materi.</p>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">1. Glosarium Istilah (Bahasa Teknis ↔ Bahasa Umum)</div>
          <div class="surface-subtitle">Cari istilah yang belum akrab agar cepat paham saat membaca program atau diskusi di plant.</div>
        </div>
        <input type="text" id="glossarySearch" class="num-input" style="max-width:300px;" placeholder="Cari istilah (mis. latch, dry-run)..." />
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Istilah Teknis</th>
              <th>Arti Bahasa Umum</th>
              <th>Penjelasan Singkat</th>
            </tr>
          </thead>
          <tbody id="glossaryBody"></tbody>
        </table>
      </div>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div>
          <div class="surface-title">2. Sumber Referensi &amp; Dokumentasi Resmi</div>
          <div class="surface-subtitle">Tautan langsung ke panduan standar internasional dan manual vendor PLC.</div>
        </div>
      </div>
      <div class="grid-auto">
        ${OFFICIAL_REFERENCES.map((ref) => `
          <div style="background:var(--bg-subtle);border:1px solid var(--border-subtle);border-radius:var(--radius-sm);padding:14px;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
              <strong style="font-size:13.5px;line-height:1.3;">${ref.title}</strong>
              <span class="tag tag-slate" style="font-size:10px;">${ref.category}</span>
            </div>
            <div style="font-size:11.5px;color:var(--accent);font-weight:600;">${ref.org}</div>
            <p style="font-size:12.5px;flex:1;">${ref.desc}</p>
            <a href="${ref.url}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm" style="align-self:flex-start;text-decoration:none;margin-top:4px;">Buka Sumber ↗</a>
          </div>
        `).join('')}
      </div>
    </div>
  `;

  function drawRows(q = '') {
    const query = q.trim().toLowerCase();
    const filtered = GLOSSARY_TERMS.filter(
      (g) => !query || g.term.toLowerCase().includes(query) || g.plain.toLowerCase().includes(query) || g.desc.toLowerCase().includes(query)
    );
    mainContent.querySelector('#glossaryBody').innerHTML = filtered.length
      ? filtered.map((g) => `
          <tr>
            <td><strong>${g.term}</strong></td>
            <td><span class="tag tag-blue">${g.plain}</span></td>
            <td style="font-size:13px;">${g.desc}</td>
          </tr>
        `).join('')
      : `<tr><td colspan="3" style="text-align:center;color:var(--ink-muted);padding:18px;">Tidak ada istilah yang cocok dengan "${q}".</td></tr>`;
  }

  drawRows('');
  mainContent.querySelector('#glossarySearch').addEventListener('input', (e) => drawRows(e.target.value));
}

/* ==========================================================================
   Router & Event Wiring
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
    case 'comms':
      mountCommsLab(mainContent, appState.progress.vendor);
      break;
    case 'debug':
      renderDebug();
      break;
    case 'reference':
      renderReference();
      break;
    case 'glossary':
      renderGlossary();
      break;
    default:
      renderHome();
  }
}

document.querySelectorAll('.nav-item').forEach((btn) => {
  btn.addEventListener('click', () => navigate(btn.dataset.view));
});

vendorSelect.addEventListener('change', (e) => {
  appState.progress.vendor = e.target.value;
  saveProgress();
  stopLadderSim();
  stopPlantSim();
  stopLadderEditor();
  renderCurrentView();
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
  }
});

// Boot
renderCurrentView();
