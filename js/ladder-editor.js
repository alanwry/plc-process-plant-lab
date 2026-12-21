/**
 * Editor Ladder Diagram Manual Interaktif (Gambar Sendiri + Simulasi Live + Auto ST)
 * Mendukung alamat dinamis Mitsubishi / Siemens / Omron / Schneider / Allen-Bradley,
 * Branch paralel (OR / Seal-In), SET/RST (Latching/pengunci), dan Timer TON (5 detik).
 */

import { getVendor } from './plc-vendors.js';
import { renderLadderSVG } from './ladder-renderer.js';

const EDITOR_STORAGE = 'plc_manual_ladder_v1';

// Generic symbolic address slots that map to any PLC brand!
const INPUT_SLOTS = [
  { key: 'IN:0', label: 'PB Start' },
  { key: 'IN:1', label: 'PB Stop' },
  { key: 'IN:2', label: 'E-Stop' },
  { key: 'IN:3', label: 'Overload' },
  { key: 'IN:4', label: 'Sensor A' },
  { key: 'IN:5', label: 'Sensor B' },
];

const BIT_SLOTS = [
  ...INPUT_SLOTS,
  { key: 'OUT:0', label: 'Motor 1' },
  { key: 'OUT:1', label: 'Motor 2' },
  { key: 'OUT:2', label: 'Lampu' },
  { key: 'OUT:3', label: 'Alarm' },
  { key: 'MEM:0', label: 'Flag M0' },
  { key: 'MEM:1', label: 'Flag M1' },
  { key: 'TMR:0', label: 'Timer T0' },
];

const OUT_SLOTS = [
  { key: 'OUT:0', label: 'Motor 1' },
  { key: 'OUT:1', label: 'Motor 2' },
  { key: 'OUT:2', label: 'Lampu' },
  { key: 'OUT:3', label: 'Alarm' },
  { key: 'MEM:0', label: 'Flag M0' },
  { key: 'MEM:1', label: 'Flag M1' },
  { key: 'TMR:0', label: 'Timer T0 (5s)' },
];

const TEMPLATES = {
  seal_in: [
    {
      comment: 'DOL Motor Starter dengan Seal-In (pengunci otomatis)',
      c1Type: 'NO', c1Addr: 'IN:0',
      branchEnable: true, branchAddr: 'OUT:0',
      c2Type: 'NO', c2Addr: 'IN:1',
      c3Type: 'NO', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  latch: [
    {
      comment: 'Sensor A mengunci (SET / latching) Alarm',
      c1Type: 'NO', c1Addr: 'IN:4',
      branchEnable: false, branchAddr: 'OUT:3',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'SET', outAddr: 'OUT:3',
    },
    {
      comment: 'PB Stop / Reset membuka kunci (RST / unlatch) Alarm',
      c1Type: 'NO', c1Addr: 'IN:0',
      branchEnable: false, branchAddr: 'OUT:3',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'RST', outAddr: 'OUT:3',
    },
  ],
  ton_delay: [
    {
      comment: 'Start mengaktifkan Timer T0 (tunda 5 detik)',
      c1Type: 'NO', c1Addr: 'IN:0',
      branchEnable: true, branchAddr: 'MEM:0',
      c2Type: 'NO', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'MEM:0',
    },
    {
      comment: 'Timer menghitung 5 detik sebelum Motor 1 jalan',
      c1Type: 'NO', c1Addr: 'MEM:0',
      branchEnable: false, branchAddr: 'MEM:0',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'TON', outAddr: 'TMR:0',
    },
    {
      comment: 'Setelah 5 detik selesai, Motor 1 menyala',
      c1Type: 'NO', c1Addr: 'TMR:0',
      branchEnable: false, branchAddr: 'OUT:0',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
  empty: [
    {
      comment: 'Rung baru — silakan susun kontak dan output di bawah',
      c1Type: 'NO', c1Addr: 'IN:0',
      branchEnable: false, branchAddr: 'OUT:0',
      c2Type: 'NONE', c2Addr: 'IN:1',
      c3Type: 'NONE', c3Addr: 'IN:2',
      outType: 'COIL', outAddr: 'OUT:0',
    },
  ],
};

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadSavedRungs() {
  try {
    const raw = localStorage.getItem(EDITOR_STORAGE);
    if (!raw) return clone(TEMPLATES.seal_in);
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : clone(TEMPLATES.seal_in);
  } catch {
    return clone(TEMPLATES.seal_in);
  }
}

const edState = {
  rungs: loadSavedRungs(),
  bits: {
    'IN:0': false,
    'IN:1': true, // Stop NC fail-safe default ON
    'IN:2': true, // E-Stop NC fail-safe default ON
    'IN:3': false,
    'IN:4': false,
    'IN:5': false,
    'OUT:0': false,
    'OUT:1': false,
    'OUT:2': false,
    'OUT:3': false,
    'MEM:0': false,
    'MEM:1': false,
    'TMR:0': false,
  },
  tmrAcc: 0,
  tmrPreset: 5.0,
  lastTick: Date.now(),
  selectedRung: 0,
};

let loopHandle = null;
let mountHost = null;
let activeVendorId = 'mitsubishi';

export function stopLadderEditor() {
  if (loopHandle) {
    clearInterval(loopHandle);
    loopHandle = null;
  }
}

function saveRungs() {
  try {
    localStorage.setItem(EDITOR_STORAGE, JSON.stringify(edState.rungs));
  } catch {
    // ignore storage errors
  }
}

function fmtAddr(key, v) {
  const [kind, numStr] = key.split(':');
  const n = Number(numStr);
  if (kind === 'IN') return v.addr.input(n);
  if (kind === 'OUT') return v.addr.output(n);
  if (kind === 'MEM') return v.addr.mem(n);
  if (kind === 'TMR') return v.addr.timer(n);
  return key;
}

function evalContact(type, key) {
  if (type === 'NONE') return true;
  const val = Boolean(edState.bits[key]);
  return type === 'NO' ? val : !val;
}

function scanOnce(dt) {
  const v = getVendor(activeVendorId);
  const renderedRungs = [];
  let timerTriggeredThisScan = false;

  edState.rungs.forEach((r, idx) => {
    const c1 = evalContact(r.c1Type, r.c1Addr);
    const br = r.branchEnable ? Boolean(edState.bits[r.branchAddr]) : false;
    const afterC1 = r.branchEnable ? (c1 || br) : c1;
    const afterC2 = afterC1 && evalContact(r.c2Type, r.c2Addr);
    const afterC3 = afterC2 && evalContact(r.c3Type, r.c3Addr);

    // Output action (top-to-bottom scan cycle like real PLC!)
    if (r.outType === 'COIL') {
      edState.bits[r.outAddr] = afterC3;
    } else if (r.outType === 'SET') {
      if (afterC3) edState.bits[r.outAddr] = true;
    } else if (r.outType === 'RST') {
      if (afterC3) edState.bits[r.outAddr] = false;
    } else if (r.outType === 'TON') {
      if (afterC3) {
        timerTriggeredThisScan = true;
        edState.tmrAcc = Math.min(edState.tmrPreset, edState.tmrAcc + dt);
      }
      edState.bits['TMR:0'] = edState.tmrAcc >= edState.tmrPreset;
    }

    const elements = [];
    if (r.branchEnable) {
      elements.push({
        type: 'BRANCH',
        activeTop: c1,
        activeBottom: br,
        activeOut: afterC1,
        top: [{ type: r.c1Type === 'NONE' ? 'NO' : r.c1Type, addr: fmtAddr(r.c1Addr, v), active: c1 }],
        bottom: [{ type: 'NO', addr: fmtAddr(r.branchAddr, v), label: 'Seal/OR', active: br }],
      });
    } else if (r.c1Type !== 'NONE') {
      elements.push({ type: r.c1Type, addr: fmtAddr(r.c1Addr, v), active: c1 });
    }
    if (r.c2Type !== 'NONE') {
      elements.push({ type: r.c2Type, addr: fmtAddr(r.c2Addr, v), active: afterC2 });
    }
    if (r.c3Type !== 'NONE') {
      elements.push({ type: r.c3Type, addr: fmtAddr(r.c3Addr, v), active: afterC3 });
    }

    if (r.outType === 'TON') {
      elements.push({
        type: 'TON',
        addr: fmtAddr('TMR:0', v),
        sub: `${edState.tmrAcc.toFixed(1)}s / ${v.timerPresetText(edState.tmrPreset)}`,
        active: afterC3,
        wireActive: afterC3,
      });
    } else {
      elements.push({
        type: r.outType,
        addr: fmtAddr(r.outAddr, v),
        active: r.outType === 'COIL' ? afterC3 : Boolean(edState.bits[r.outAddr]),
        wireActive: afterC3,
      });
    }

    renderedRungs.push({
      number: String(idx).padStart(3, '0'),
      comment: r.comment || `Rung ${idx + 1}`,
      leftRailOn: true,
      power: afterC3,
      elements,
    });
  });

  if (!timerTriggeredThisScan) {
    edState.tmrAcc = 0;
    edState.bits['TMR:0'] = false;
  }

  return renderedRungs;
}

function generateSTCode(v) {
  return edState.rungs.map((r, idx) => {
    const parts = [];
    const c1Expr = r.c1Type === 'NO' ? fmtAddr(r.c1Addr, v) : r.c1Type === 'NC' ? `NOT ${fmtAddr(r.c1Addr, v)}` : '';
    if (r.branchEnable) {
      parts.push(`(${c1Expr || 'TRUE'} OR ${fmtAddr(r.branchAddr, v)})`);
    } else if (c1Expr) {
      parts.push(c1Expr);
    }
    if (r.c2Type !== 'NONE') parts.push(`${r.c2Type === 'NC' ? 'NOT ' : ''}${fmtAddr(r.c2Addr, v)}`);
    if (r.c3Type !== 'NONE') parts.push(`${r.c3Type === 'NC' ? 'NOT ' : ''}${fmtAddr(r.c3Addr, v)}`);
    const cond = parts.length ? parts.join(' AND ') : 'TRUE';
    const out = fmtAddr(r.outAddr, v);
    const cmt = r.comment ? `// Rung ${idx}: ${r.comment}\n` : '';
    if (r.outType === 'COIL') return `${cmt}${out} := ${cond};`;
    if (r.outType === 'SET') return `${cmt}IF ${cond} THEN ${out} := TRUE; END_IF;`;
    if (r.outType === 'RST') return `${cmt}IF ${cond} THEN ${out} := FALSE; END_IF;`;
    return `${cmt}${fmtAddr('TMR:0', v)}(IN := ${cond}, PT := T#${edState.tmrPreset}s);`;
  }).join('\n\n');
}

function renderLiveArea() {
  if (!mountHost) return;
  const v = getVendor(activeVendorId);
  const rungs = scanOnce(0);
  const svgHost = mountHost.querySelector('#edSvgHost');
  if (svgHost) svgHost.innerHTML = renderLadderSVG(rungs);

  // Detect Double Coil warning
  const seenCoils = {};
  const dupes = [];
  edState.rungs.forEach((r) => {
    if (r.outType === 'COIL') {
      if (seenCoils[r.outAddr]) dupes.push(fmtAddr(r.outAddr, v));
      seenCoils[r.outAddr] = true;
    }
  });
  const warnHost = mountHost.querySelector('#edWarningHost');
  if (warnHost) {
    warnHost.innerHTML = dupes.length
      ? `<div class="callout callout-warn" style="margin:10px 0 0;"><strong>Peringatan Double Coil Syndrome (alamat output ditulis ganda):</strong> Output <code>${[...new Set(dupes)].join(', ')}</code> dipakai lebih dari satu koil biasa. Rung terbawah akan menimpa rung di atasnya!</div>`
      : '';
  }

  // Output lamps
  const outHost = mountHost.querySelector('#edOutputLamps');
  if (outHost) {
    outHost.innerHTML = ['OUT:0', 'OUT:1', 'OUT:2', 'OUT:3', 'MEM:0', 'TMR:0'].map((k) => {
      const on = Boolean(edState.bits[k]);
      return `<span class="tag ${on ? 'tag-green' : 'tag-slate'} mono">${fmtAddr(k, v)}: ${on ? 'ON' : 'OFF'}</span>`;
    }).join('');
  }

  // Auto ST preview
  const stHost = mountHost.querySelector('#edStHost');
  if (stHost) stHost.textContent = generateSTCode(v);
}

export function mountLadderEditor(container, vendorId) {
  stopLadderEditor();
  mountHost = container;
  activeVendorId = vendorId;
  const v = getVendor(vendorId);
  if (edState.selectedRung >= edState.rungs.length) edState.selectedRung = 0;

  const opts = (list, selected) =>
    list.map((it) => `<option value="${it.key}" ${it.key === selected ? 'selected' : ''}>${fmtAddr(it.key, v)} (${it.label})</option>`).join('');

  const typeOpts = (sel, allowNone = true) => `
    ${allowNone ? `<option value="NONE" ${sel === 'NONE' ? 'selected' : ''}>— (Kosong)</option>` : ''}
    <option value="NO" ${sel === 'NO' ? 'selected' : ''}>NO | | (Normal Terbuka)</option>
    <option value="NC" ${sel === 'NC' ? 'selected' : ''}>NC |/| (Normal Tertutup)</option>
  `;

  const r = edState.rungs[edState.selectedRung];

  container.innerHTML = `
    <div class="page-header">
      <h1>Editor Ladder Diagram Manual</h1>
      <p>Rakit sendiri rung PLC kamu, pilih alamat sesuai standar <strong>${v.name}</strong>, jalankan simulasi langsung (<em>scan cycle</em> real-time), dan lihat hasil terjemahan otomatis ke <strong>Structured Text (ST)</strong>.</p>
    </div>

    <div class="surface">
      <div class="surface-header">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <span style="font-size:12px;font-weight:700;color:var(--ink-muted);">Template:</span>
          <button class="btn btn-sm btn-secondary" data-tpl="seal_in">DOL Seal-In</button>
          <button class="btn btn-sm btn-secondary" data-tpl="latch">Latch SET/RST</button>
          <button class="btn btn-sm btn-secondary" data-tpl="ton_delay">Timer TON (5s)</button>
          <button class="btn btn-sm btn-secondary" data-tpl="empty">Kosong</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-sm btn-primary" id="edAddRung">+ Tambah Rung</button>
          <button class="btn btn-sm btn-secondary" id="edExportBtn">Ekspor JSON</button>
        </div>
      </div>

      <div class="ladder-frame" id="edSvgHost"></div>
      <div id="edWarningHost"></div>

      <div style="margin-top:12px;display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        <span style="font-size:12px;font-weight:700;color:var(--ink-muted);margin-right:4px;">Status Output:</span>
        <div id="edOutputLamps" style="display:flex;gap:6px;flex-wrap:wrap;"></div>
      </div>
    </div>

    <div class="grid-2" style="margin-top:16px;align-items:start;">
      <!-- Rung Inspector / Editor Controls -->
      <div class="surface" style="margin:0;">
        <div class="surface-header">
          <div>
            <div class="surface-title">Edit Rung ${String(edState.selectedRung).padStart(3, '0')}</div>
            <div class="surface-subtitle">Pilih rung di bawah untuk mengubah kontak, branch (pengunci), atau koil.</div>
          </div>
          <button class="btn btn-sm btn-danger" id="edDelRung" ${edState.rungs.length <= 1 ? 'disabled' : ''}>Hapus</button>
        </div>

        <div class="pill-tabs" style="margin-bottom:12px;">
          ${edState.rungs.map((_, idx) => `<button class="pill-tab ${idx === edState.selectedRung ? 'active' : ''}" data-sel-rung="${idx}">Rung ${String(idx).padStart(3, '0')}</button>`).join('')}
        </div>

        <div class="slider-row">
          <label style="font-size:11.5px;font-weight:700;color:var(--ink-muted)">Komentar Rung</label>
          <input type="text" class="num-input" id="edComment" value="${String(r.comment || '').replace(/"/g, '&quot;')}" />
        </div>

        <div class="grid-2" style="gap:10px;margin-bottom:10px;">
          <div class="sandbox-slot">
            <label>Kontak 1</label>
            <select id="edC1Type">${typeOpts(r.c1Type, false)}</select>
            <select id="edC1Addr">${opts(BIT_SLOTS, r.c1Addr)}</select>
          </div>
          <div class="sandbox-slot">
            <label>Branch Paralel (OR / Seal-In)</label>
            <select id="edBranchOn">
              <option value="0" ${!r.branchEnable ? 'selected' : ''}>Tidak Aktif</option>
              <option value="1" ${r.branchEnable ? 'selected' : ''}>Aktif (OR / Pengunci)</option>
            </select>
            <select id="edBranchAddr" ${!r.branchEnable ? 'disabled' : ''}>${opts(BIT_SLOTS, r.branchAddr)}</select>
          </div>
          <div class="sandbox-slot">
            <label>Kontak 2 (Seri / AND)</label>
            <select id="edC2Type">${typeOpts(r.c2Type, true)}</select>
            <select id="edC2Addr" ${r.c2Type === 'NONE' ? 'disabled' : ''}>${opts(BIT_SLOTS, r.c2Addr)}</select>
          </div>
          <div class="sandbox-slot">
            <label>Kontak 3 (Seri / AND)</label>
            <select id="edC3Type">${typeOpts(r.c3Type, true)}</select>
            <select id="edC3Addr" ${r.c3Type === 'NONE' ? 'disabled' : ''}>${opts(BIT_SLOTS, r.c3Addr)}</select>
          </div>
        </div>

        <div class="sandbox-slot">
          <label>Instruksi Output (Kanan)</label>
          <div class="grid-2" style="gap:8px;">
            <select id="edOutType">
              <option value="COIL" ${r.outType === 'COIL' ? 'selected' : ''}>COIL ( ) — Output Biasa</option>
              <option value="SET" ${r.outType === 'SET' ? 'selected' : ''}>SET (S) — Latch / Kunci ON</option>
              <option value="RST" ${r.outType === 'RST' ? 'selected' : ''}>RST (R) — Unlatch / Reset</option>
              <option value="TON" ${r.outType === 'TON' ? 'selected' : ''}>TON — Timer Tunda 5 dtk</option>
            </select>
            <select id="edOutAddr" ${r.outType === 'TON' ? 'disabled' : ''}>${opts(OUT_SLOTS, r.outType === 'TON' ? 'TMR:0' : r.outAddr)}</select>
          </div>
        </div>
      </div>

      <!-- Virtual Inputs + Auto ST Preview -->
      <div style="display:flex;flex-direction:column;gap:16px;">
        <div class="surface" style="margin:0;">
          <div class="surface-title" style="margin-bottom:4px;">Sakelar Input Virtual</div>
          <div class="surface-subtitle" style="margin-bottom:10px;">Klik untuk menguji rangkaian yang baru kamu gambar.</div>
          <div class="sim-controls-grid" style="grid-template-columns:repeat(2,minmax(0,1fr));">
            ${INPUT_SLOTS.map((it) => {
              const on = Boolean(edState.bits[it.key]);
              const isFault = it.key === 'IN:3';
              return `
                <button class="io-switch ${on ? (isFault ? 'trip' : 'on') : ''}" data-ed-in="${it.key}">
                  <div class="io-switch-top">
                    <span class="io-switch-addr">${fmtAddr(it.key, v)}</span>
                    <span class="io-led"></span>
                  </div>
                  <div class="io-switch-name">${it.label}</div>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="surface" style="margin:0;">
          <div class="surface-title" style="margin-bottom:4px;">Terjemahan Otomatis → Structured Text (ST)</div>
          <div class="surface-subtitle" style="margin-bottom:8px;">Biar makin paham hubungan antara gambar Ladder dan kode teks.</div>
          <pre class="code-block" id="edStHost" style="font-size:12px;"></pre>
        </div>
      </div>
    </div>
  `;

  // Bind template buttons
  container.querySelectorAll('[data-tpl]').forEach((btn) => {
    btn.addEventListener('click', () => {
      edState.rungs = clone(TEMPLATES[btn.dataset.tpl]);
      edState.selectedRung = 0;
      edState.tmrAcc = 0;
      saveRungs();
      mountLadderEditor(container, vendorId);
    });
  });

  // Add / Delete rung
  container.querySelector('#edAddRung').addEventListener('click', () => {
    if (edState.rungs.length >= 8) return;
    edState.rungs.push(clone(TEMPLATES.empty[0]));
    edState.selectedRung = edState.rungs.length - 1;
    saveRungs();
    mountLadderEditor(container, vendorId);
  });
  container.querySelector('#edDelRung').addEventListener('click', () => {
    if (edState.rungs.length <= 1) return;
    edState.rungs.splice(edState.selectedRung, 1);
    edState.selectedRung = Math.max(0, edState.selectedRung - 1);
    saveRungs();
    mountLadderEditor(container, vendorId);
  });

  // Export JSON
  container.querySelector('#edExportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify({ vendor: v.id, rungs: edState.rungs }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `ladder-${v.id}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  });

  // Select rung tab
  container.querySelectorAll('[data-sel-rung]').forEach((btn) => {
    btn.addEventListener('click', () => {
      edState.selectedRung = Number(btn.dataset.selRung);
      mountLadderEditor(container, vendorId);
    });
  });

  // Bind form controls
  const bind = (id, fn, rerender = false) => {
    const el = container.querySelector(id);
    if (!el) return;
    el.addEventListener(el.tagName === 'INPUT' ? 'input' : 'change', (e) => {
      fn(e.target.value);
      saveRungs();
      if (rerender) mountLadderEditor(container, vendorId);
      else renderLiveArea();
    });
  };
  bind('#edComment', (val) => { r.comment = val; });
  bind('#edC1Type', (val) => { r.c1Type = val; });
  bind('#edC1Addr', (val) => { r.c1Addr = val; });
  bind('#edBranchOn', (val) => { r.branchEnable = val === '1'; }, true);
  bind('#edBranchAddr', (val) => { r.branchAddr = val; });
  bind('#edC2Type', (val) => { r.c2Type = val; }, true);
  bind('#edC2Addr', (val) => { r.c2Addr = val; });
  bind('#edC3Type', (val) => { r.c3Type = val; }, true);
  bind('#edC3Addr', (val) => { r.c3Addr = val; });
  bind('#edOutType', (val) => {
    r.outType = val;
    if (val === 'TON') r.outAddr = 'TMR:0';
    else if (r.outAddr === 'TMR:0') r.outAddr = 'OUT:0';
  }, true);
  bind('#edOutAddr', (val) => { r.outAddr = val; });

  // Bind virtual input switches
  container.querySelectorAll('[data-ed-in]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.edIn;
      edState.bits[k] = !edState.bits[k];
      btn.classList.toggle('on', edState.bits[k] && k !== 'IN:3');
      btn.classList.toggle('trip', edState.bits[k] && k === 'IN:3');
      renderLiveArea();
    });
  });

  // Start real-time scan cycle
  edState.lastTick = Date.now();
  renderLiveArea();
  loopHandle = setInterval(() => {
    const now = Date.now();
    const dt = Math.min(0.2, (now - edState.lastTick) / 1000);
    edState.lastTick = now;
    const rungs = scanOnce(dt);
    const svgHost = mountHost?.querySelector('#edSvgHost');
    if (svgHost) svgHost.innerHTML = renderLadderSVG(rungs);
    const outHost = mountHost?.querySelector('#edOutputLamps');
    if (outHost) {
      outHost.innerHTML = ['OUT:0', 'OUT:1', 'OUT:2', 'OUT:3', 'MEM:0', 'TMR:0'].map((k) => {
        const on = Boolean(edState.bits[k]);
        return `<span class="tag ${on ? 'tag-green' : 'tag-slate'} mono">${fmtAddr(k, v)}: ${on ? 'ON' : 'OFF'}</span>`;
      }).join('');
    }
  }, 120);
}
